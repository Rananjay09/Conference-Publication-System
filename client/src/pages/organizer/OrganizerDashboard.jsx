import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Download, Settings2, ArrowRight } from 'lucide-react';
import { conferenceService } from '../../services/conferenceService';
import { adminService } from '../../services/adminService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, formatDateRange } from '../../utils/formatters';

export default function OrganizerDashboard() {
  const { showToast } = useDemoRole();
  const [conferences, setConferences] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([conferenceService.getAll(), adminService.getReportsOverview()])
      .then(([confs, rep]) => {
        if (!active) return;
        setConferences(confs || []);
        setReport(rep);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleExportCsv = async () => {
    try {
      await adminService.exportCsv();
      showToast('Conference report exported as CSV.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const s = report?.summary || {};

  const columns = [
    {
      key: 'acronym',
      header: 'Conference',
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-900">{row.acronym}</p>
          <p className="text-xs text-slate-600">{row.title}</p>
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Conference Dates',
      render: (row) => (
        <span className="text-xs text-slate-700 whitespace-nowrap">
          {formatDateRange(row.startDate, row.endDate)}
        </span>
      ),
    },
    {
      key: 'submissionDeadline',
      header: 'Submission Due',
      render: (row) => (
        <span className="text-xs tabular-nums whitespace-nowrap">
          {formatDate(row.deadlines?.submission)}
        </span>
      ),
    },
    {
      key: 'cameraReady',
      header: 'Camera-Ready',
      render: (row) => (
        <span className="text-xs tabular-nums whitespace-nowrap">
          {formatDate(row.deadlines?.cameraReady)}
        </span>
      ),
    },
    {
      key: 'submissions',
      header: 'Submissions',
      render: (row) => (
        <span className="text-xs font-semibold tabular-nums">
          {row.stats?.totalSubmissions ?? 0} ({row.stats?.acceptedCount ?? 0} accepted)
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Link
          to={`/dashboard/organizer/conferences/${row._id}/edit`}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded"
        >
          <Settings2 className="w-3.5 h-3.5" />
          Edit
        </Link>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Organizer Dashboard"
        subtitle="Manage conference schedules, Calls for Papers, deadlines, and proceedings export."
        breadcrumbs={[{ label: 'Workspace' }, { label: 'Organizer Dashboard' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-md"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <Link
              to="/dashboard/organizer/conferences/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
            >
              <CalendarPlus className="w-4 h-4" />
              Create Conference
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Total Conferences</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {s.totalConferences ?? conferences.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Open CFPs</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {s.openConferences ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Total Papers</p>
          <p className="text-2xl font-bold text-navy-900 mt-1 tabular-nums">
            {s.totalSubmissions ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Reviews Completed</p>
          <p className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
            {s.completedReviews ?? 0} / {(s.completedReviews ?? 0) + (s.pendingReviews ?? 0)}
          </p>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">Conference Portfolio & Deadlines</h2>
        <Link
          to="/dashboard/organizer/conferences"
          className="text-xs font-semibold text-navy-800 hover:underline inline-flex items-center gap-1"
        >
          Manage all <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <DataTable columns={columns} data={conferences} loading={loading} />
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Download } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { conferenceService } from '../../services/conferenceService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';

export default function ReportsPage() {
  const { showToast } = useDemoRole();
  const [conferences, setConferences] = useState([]);
  const [conferenceId, setConferenceId] = useState('all');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    conferenceService.getAll().then((list) => setConferences(list || []));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminService
      .getReportsOverview({ conferenceId: conferenceId !== 'all' ? conferenceId : undefined })
      .then((data) => {
        if (active) setReport(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [conferenceId]);

  const handleExportCsv = async () => {
    try {
      await adminService.exportCsv({
        conferenceId: conferenceId !== 'all' ? conferenceId : undefined,
      });
      showToast('Exported conference submission & review data to CSV.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const s = report?.summary || {};

  const workloadColumns = [
    {
      key: 'name',
      header: 'Reviewer',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.name}</p>
          <p className="text-xs text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'affiliation',
      header: 'Affiliation',
      render: (row) => <span className="text-xs text-slate-700">{row.affiliation}</span>,
    },
    {
      key: 'assigned',
      header: 'Assigned',
      render: (row) => <span className="text-xs font-semibold tabular-nums">{row.assigned}</span>,
    },
    {
      key: 'completed',
      header: 'Completed',
      render: (row) => (
        <span className="text-xs font-semibold text-emerald-700 tabular-nums">
          {row.completed}
        </span>
      ),
    },
    {
      key: 'pending',
      header: 'Pending',
      render: (row) => (
        <span className="text-xs font-semibold text-amber-700 tabular-nums">{row.pending}</span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Conference Reports & CSV Export"
        subtitle="Submission analytics, review completion metrics, reviewer workload, and downloadable CSV proceedings data."
        breadcrumbs={[{ label: 'Workspace' }, { label: 'Reports & Export' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={conferenceId}
              onChange={(e) => setConferenceId(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
            >
              <option value="all">All Conferences</option>
              {conferences.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.acronym}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV Report
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs text-slate-500 uppercase font-medium">Total Submissions</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {s.totalSubmissions ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs text-slate-500 uppercase font-medium">Accepted</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {s.acceptedPapers ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs text-slate-500 uppercase font-medium">Rejected</p>
          <p className="text-2xl font-bold text-red-700 mt-1 tabular-nums">
            {s.rejectedPapers ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs text-slate-500 uppercase font-medium">Pending Reviews</p>
          <p className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {s.pendingReviews ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs text-slate-500 uppercase font-medium">Completed Reviews</p>
          <p className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
            {s.completedReviews ?? 0}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white border border-slate-200 rounded-md p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Submissions by Status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report?.statusDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0f2342" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-md p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Submissions by Track</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report?.trackDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="track" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2b579a" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <h2 className="text-base font-semibold text-slate-900 mb-3">
        Reviewer Workload & Completion Summary
      </h2>
      <DataTable
        columns={workloadColumns}
        data={report?.reviewerWorkload || []}
        loading={loading}
        rowKey={(r) => r.reviewerId}
      />
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Edit3, Eye } from 'lucide-react';
import { conferenceService } from '../../services/conferenceService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, formatDateRange } from '../../utils/formatters';

export default function ConferenceManagementPage() {
  const { showToast } = useDemoRole();
  const [conferences, setConferences] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadConferences = useCallback(async () => {
    setLoading(true);
    try {
      const list = await conferenceService.getAll();
      setConferences(list || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConferences();
  }, [loadConferences]);

  const handleStatusChange = async (confId, newStatus) => {
    try {
      const res = await conferenceService.updateStatus(confId, newStatus);
      showToast(res.message);
      await loadConferences();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const columns = [
    {
      key: 'acronym',
      header: 'Acronym & Title',
      render: (row) => (
        <div>
          <p className="font-semibold text-navy-900">{row.acronym}</p>
          <p className="text-xs text-slate-600">{row.title}</p>
          <p className="text-[11px] text-slate-400">{row.venue}</p>
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Event Dates',
      render: (row) => (
        <span className="text-xs whitespace-nowrap">
          {formatDateRange(row.startDate, row.endDate)}
        </span>
      ),
    },
    {
      key: 'submission',
      header: 'Submission Due',
      render: (row) => (
        <span className="text-xs tabular-nums whitespace-nowrap">
          {formatDate(row.deadlines?.submission)}
        </span>
      ),
    },
    {
      key: 'tracks',
      header: 'Tracks',
      render: (row) => (
        <span className="text-xs text-slate-600">{row.tracks?.length || 0} tracks</span>
      ),
    },
    {
      key: 'status',
      header: 'Lifecycle State',
      render: (row) => (
        <div className="flex flex-col gap-1.5">
          <StatusBadge status={row.status} />
          <select
            value={row.status}
            onChange={(e) => handleStatusChange(row._id, e.target.value)}
            aria-label={`Update status for ${row.acronym}`}
            className="px-2 py-1 text-[11px] bg-white border border-slate-300 rounded"
          >
            <option value="draft">Draft</option>
            <option value="open">Open (Published)</option>
            <option value="review">In Peer Review</option>
            <option value="closed">Closed</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Link
            to={`/dashboard/organizer/conferences/${row._id}/edit`}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-navy-50 text-navy-800 border border-navy-200 rounded hover:bg-navy-100"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit
          </Link>
          <Link
            to={`/conferences/${row._id}`}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-100 text-slate-700 rounded hover:bg-slate-200"
          >
            <Eye className="w-3.5 h-3.5" />
            Public CFP
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Conferences & Call for Papers"
        subtitle="Create, update, publish, or close academic conferences and configure submission deadlines."
        breadcrumbs={[
          { label: 'Organizer', to: '/dashboard/organizer' },
          { label: 'Conferences' },
        ]}
        actions={
          <Link
            to="/dashboard/organizer/conferences/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
          >
            <CalendarPlus className="w-4 h-4" />
            New Conference
          </Link>
        }
      />

      <DataTable columns={columns} data={conferences} loading={loading} />
    </div>
  );
}

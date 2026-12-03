import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, FileEdit, Eye } from 'lucide-react';
import { assignmentService } from '../../services/assignmentService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate } from '../../utils/formatters';

export default function AssignedPapersPage() {
  const { activeUser, showToast } = useDemoRole();
  const [assignments, setAssignments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await assignmentService.getAll({ mine: 'true' });
      setAssignments(list || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, activeUser?._id]);

  const handleRespond = async (id, response) => {
    try {
      const res = await assignmentService.respond(id, response);
      showToast(res.message);
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filtered =
    filter === 'all'
      ? assignments
      : filter === 'invited'
      ? assignments.filter((a) => a.invitationStatus === 'invited')
      : assignments.filter(
          (a) => a.invitationStatus === 'accepted' && a.reviewStatus === filter
        );

  const columns = [
    {
      key: 'id',
      header: 'Submission ID',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-navy-900">
          {row.submission?.submissionId}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Paper Title',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.submission?.title}</p>
          <p className="text-xs text-slate-500">
            {row.conference?.acronym} · {row.submission?.track}
          </p>
        </div>
      ),
    },
    {
      key: 'deadline',
      header: 'Deadline',
      render: (row) => <span className="text-xs tabular-nums">{formatDate(row.deadline)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge
          status={row.invitationStatus === 'invited' ? 'invited' : row.reviewStatus}
        />
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) =>
        row.invitationStatus === 'invited' ? (
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => handleRespond(row._id, 'accepted')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-emerald-700 text-white rounded"
            >
              <Check className="w-3.5 h-3.5" />
              Accept
            </button>
            <button
              type="button"
              onClick={() => handleRespond(row._id, 'declined')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-red-50 text-red-700 border border-red-200 rounded"
            >
              <X className="w-3.5 h-3.5" />
              Decline
            </button>
          </div>
        ) : row.invitationStatus === 'declined' ? (
          <span className="text-xs text-slate-400">Declined</span>
        ) : (
          <Link
            to={`/dashboard/reviewer/review/${row.submission?._id}`}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-navy-900 text-white rounded"
          >
            {row.reviewStatus === 'completed' ? (
              <>
                <Eye className="w-3.5 h-3.5" /> Open
              </>
            ) : (
              <>
                <FileEdit className="w-3.5 h-3.5" /> Evaluate
              </>
            )}
          </Link>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Assigned Papers"
        subtitle="Filter invitations, in-progress evaluations, and completed double-blind reviews."
        breadcrumbs={[
          { label: 'Reviewer', to: '/dashboard/reviewer' },
          { label: 'Assigned Papers' },
        ]}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { key: 'all', label: 'All' },
          { key: 'invited', label: 'New Invitations' },
          { key: 'pending', label: 'Pending Review' },
          { key: 'in_progress', label: 'Drafts In Progress' },
          { key: 'completed', label: 'Completed' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
              filter === tab.key
                ? 'bg-navy-900 text-white border-navy-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <DataTable columns={columns} data={filtered} loading={loading} />
    </div>
  );
}

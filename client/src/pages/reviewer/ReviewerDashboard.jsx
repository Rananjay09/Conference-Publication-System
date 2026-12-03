import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Check, X, FileEdit, Eye } from 'lucide-react';
import { assignmentService } from '../../services/assignmentService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, daysRemainingLabel } from '../../utils/formatters';

export default function ReviewerDashboard() {
  const { activeUser, showToast } = useDemoRole();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const list = await assignmentService.getAll({ mine: 'true' });
      setAssignments(list || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments, activeUser?._id]);

  const handleRespond = async (assignmentId, response) => {
    try {
      const res = await assignmentService.respond(assignmentId, response);
      showToast(res.message);
      await loadAssignments();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const activeAssignments = assignments.filter((a) => a.invitationStatus !== 'declined');
  const pendingCount = activeAssignments.filter((a) => a.reviewStatus !== 'completed').length;
  const completedCount = activeAssignments.filter((a) => a.reviewStatus === 'completed').length;

  const nextDeadline = activeAssignments
    .filter((a) => a.reviewStatus !== 'completed' && a.deadline)
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))[0]?.deadline;

  const columns = [
    {
      key: 'submissionId',
      header: 'Submission ID',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-navy-900 whitespace-nowrap">
          {row.submission?.submissionId || '—'}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Paper Title',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.submission?.title}</p>
          <p className="text-xs text-slate-500 mt-0.5">{row.conference?.acronym}</p>
        </div>
      ),
    },
    {
      key: 'track',
      header: 'Research Track',
      render: (row) => <span className="text-xs text-slate-600">{row.submission?.track}</span>,
    },
    {
      key: 'assignedAt',
      header: 'Assigned Date',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
          {formatDate(row.assignedAt)}
        </span>
      ),
    },
    {
      key: 'deadline',
      header: 'Review Deadline',
      render: (row) => (
        <div className="text-xs tabular-nums whitespace-nowrap">
          <span className="font-medium text-slate-800 block">{formatDate(row.deadline)}</span>
          <span className="text-[11px] text-amber-700">{daysRemainingLabel(row.deadline)}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Review Status',
      render: (row) => (
        <div className="flex flex-col gap-1">
          <StatusBadge
            status={row.invitationStatus === 'invited' ? 'invited' : row.reviewStatus}
          />
          {row.invitationStatus === 'declined' && <StatusBadge status="declined" />}
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => {
        if (row.invitationStatus === 'invited') {
          return (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleRespond(row._id, 'accepted')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded"
              >
                <Check className="w-3.5 h-3.5" />
                Accept
              </button>
              <button
                type="button"
                onClick={() => handleRespond(row._id, 'declined')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded"
              >
                <X className="w-3.5 h-3.5" />
                Decline
              </button>
            </div>
          );
        }

        if (row.invitationStatus === 'declined') {
          return <span className="text-xs text-slate-400">Declined</span>;
        }

        return (
          <Link
            to={`/dashboard/reviewer/review/${row.submission?._id}`}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded whitespace-nowrap"
          >
            {row.reviewStatus === 'completed' ? (
              <>
                <Eye className="w-3.5 h-3.5" />
                View Review
              </>
            ) : (
              <>
                <FileEdit className="w-3.5 h-3.5" />
                Review Paper
              </>
            )}
          </Link>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Reviewer Dashboard"
        subtitle={`Program Committee workspace for ${activeUser?.name || 'Reviewer'} — inspect assignments, manage invitations, and submit peer evaluations.`}
        breadcrumbs={[{ label: 'Workspace' }, { label: 'Reviewer Dashboard' }]}
        actions={
          <Link
            to="/dashboard/profile"
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-md"
          >
            Update Research Expertise
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Assigned Papers</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {activeAssignments.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Pending Reviews</p>
          <p className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">{pendingCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Completed Reviews</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{completedCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Next Deadline</p>
          <p className="text-lg font-bold text-navy-900 mt-1 tabular-nums">
            {nextDeadline ? formatDate(nextDeadline) : 'All Done'}
          </p>
        </div>
      </div>

      <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-3">
        <ClipboardCheck className="w-4 h-4 text-navy-700" />
        Assigned Manuscripts & Invitations
      </h2>

      <DataTable
        columns={columns}
        data={assignments}
        loading={loading}
        emptyTitle="No papers assigned"
        emptyDescription="When a Conference Chair invites you to review a manuscript, it will appear here."
      />
    </div>
  );
}

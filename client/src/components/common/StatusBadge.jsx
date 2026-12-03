const STATUS_STYLES = {
  // Submission & Decision statuses
  accepted: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  accepted_with_revision: 'bg-amber-50 text-amber-800 border-amber-200',
  rejected: 'bg-red-50 text-red-800 border-red-200',
  under_review: 'bg-blue-50 text-blue-800 border-blue-200',
  submitted: 'bg-blue-50 text-blue-800 border-blue-200',
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  withdrawn: 'bg-slate-100 text-slate-500 border-slate-200 line-through',
  // Conference statuses
  open: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  review: 'bg-blue-50 text-blue-800 border-blue-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-200',
  archived: 'bg-slate-100 text-slate-500 border-slate-200',
  // Review & Invitation statuses
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  in_progress: 'bg-blue-50 text-blue-800 border-blue-200',
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  invited: 'bg-amber-50 text-amber-800 border-amber-200',
  declined: 'bg-red-50 text-red-800 border-red-200',
  reopened: 'bg-amber-50 text-amber-800 border-amber-200',
  unassigned: 'bg-slate-100 text-slate-600 border-slate-200',
  // User & COI statuses
  active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  inactive: 'bg-red-50 text-red-800 border-red-200',
  resolved: 'bg-slate-100 text-slate-600 border-slate-200',
};

const LABELS = {
  accepted: 'Accepted',
  accepted_with_revision: 'Accepted w/ Revision',
  rejected: 'Rejected',
  under_review: 'Under Review',
  submitted: 'Submitted',
  draft: 'Draft',
  withdrawn: 'Withdrawn',
  open: 'Open for Submissions',
  review: 'In Peer Review',
  closed: 'Closed',
  archived: 'Archived',
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  invited: 'Invited',
  declined: 'Declined',
  reopened: 'Reopened',
  unassigned: 'Unassigned',
  active: 'Active',
  inactive: 'Inactive',
  resolved: 'Resolved',
};

export default function StatusBadge({ status, label }) {
  const key = String(status || 'pending').toLowerCase();
  const style = STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  const text = label || LABELS[key] || key.replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium border whitespace-nowrap ${style}`}
    >
      {text}
    </span>
  );
}

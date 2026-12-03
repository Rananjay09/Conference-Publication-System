export const formatDate = (value, includeTime = false) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  const options = includeTime
    ? { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { year: 'numeric', month: 'short', day: 'numeric' };

  return date.toLocaleDateString('en-US', options);
};

export const formatDateRange = (start, end) => {
  if (!start || !end) return '—';
  const s = new Date(start);
  const e = new Date(end);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return '—';
  return `${s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${e.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
};

export const formatFileSize = (bytes) => {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const daysRemainingLabel = (dateStr) => {
  if (!dateStr) return '—';
  const target = new Date(dateStr);
  const diffDays = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return `${Math.abs(diffDays)}d ago`;
  if (diffDays === 0) return 'Today';
  return `${diffDays}d left`;
};

export const ROLE_META = {
  author: {
    label: 'Author',
    dashboardPath: '/dashboard/author',
    description: 'Submit papers, upload manuscripts, track decisions, and post rebuttals',
  },
  reviewer: {
    label: 'Reviewer',
    dashboardPath: '/dashboard/reviewer',
    description: 'Evaluate assigned manuscripts, declare conflicts, and join PC discussions',
  },
  chair: {
    label: 'Conference Chair',
    dashboardPath: '/dashboard/chair',
    description: 'Assign reviewers, monitor conflicts, publish decisions, and view reports',
  },
  organizer: {
    label: 'Organizer',
    dashboardPath: '/dashboard/organizer',
    description: 'Create conferences, configure tracks and deadlines, and export reports',
  },
  admin: {
    label: 'Administrator',
    dashboardPath: '/dashboard/admin',
    description: 'Manage user accounts, role permissions, conferences, and audit logs',
  },
};

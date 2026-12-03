import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileText, Clock, Eye } from 'lucide-react';
import { submissionService } from '../../services/submissionService';
import { conferenceService } from '../../services/conferenceService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate, daysRemainingLabel } from '../../utils/formatters';

export default function AuthorDashboard() {
  const { activeUser } = useDemoRole();
  const [submissions, setSubmissions] = useState([]);
  const [conferences, setConferences] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      submissionService.getAll({ mine: 'true' }),
      conferenceService.getAll({ status: 'open' }),
    ])
      .then(([subs, confs]) => {
        if (!active) return;
        setSubmissions(subs || []);
        setConferences(confs || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeUser?._id]);

  const total = submissions.length;
  const underReview = submissions.filter((s) =>
    ['submitted', 'under_review'].includes(s.status)
  ).length;
  const accepted = submissions.filter((s) =>
    ['accepted', 'accepted_with_revision'].includes(s.status)
  ).length;
  const rejected = submissions.filter((s) => s.status === 'rejected').length;

  const filteredSubmissions =
    statusFilter === 'all'
      ? submissions
      : submissions.filter((s) => s.status === statusFilter);

  const columns = [
    {
      key: 'submissionId',
      header: 'Submission ID',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-navy-900 whitespace-nowrap">
          {row.submissionId}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Paper Title',
      render: (row) => (
        <div>
          <Link
            to={`/dashboard/author/submissions/${row._id}`}
            className="font-medium text-slate-900 hover:text-navy-800 hover:underline"
          >
            {row.title}
          </Link>
          <p className="text-xs text-slate-500 mt-0.5">{row.category}</p>
        </div>
      ),
    },
    {
      key: 'conference',
      header: 'Conference',
      render: (row) => (
        <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
          {row.conference?.acronym || '—'}
        </span>
      ),
    },
    {
      key: 'track',
      header: 'Track',
      render: (row) => <span className="text-xs text-slate-600">{row.track}</span>,
    },
    {
      key: 'submittedAt',
      header: 'Submission Date',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
          {formatDate(row.submittedAt || row.createdAt)}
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
          to={`/dashboard/author/submissions/${row._id}`}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-navy-800 bg-navy-50 hover:bg-navy-100 rounded border border-navy-200 whitespace-nowrap"
        >
          <Eye className="w-3.5 h-3.5" />
          Details
        </Link>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Author Dashboard"
        subtitle={`Welcome back, ${activeUser?.name || 'Author'} — track your submissions, deadlines, and editorial decisions.`}
        breadcrumbs={[{ label: 'Workspace' }, { label: 'Author Dashboard' }]}
        actions={
          <Link
            to="/dashboard/author/submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
          >
            <Plus className="w-4 h-4" />
            Submit New Paper
          </Link>
        }
      />

      {/* Key Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Total Submissions</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Under Review</p>
          <p className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">{underReview}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Accepted Papers</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{accepted}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Rejected Papers</p>
          <p className="text-2xl font-bold text-red-700 mt-1 tabular-nums">{rejected}</p>
        </div>
      </div>

      {/* Upcoming Deadlines Strip */}
      <div className="bg-white border border-slate-200 rounded-md p-4 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-navy-700" />
            Upcoming Submission Deadlines
          </h2>
          <Link to="/conferences" className="text-xs font-medium text-navy-800 hover:underline">
            Browse all conferences
          </Link>
        </div>
        {conferences.length === 0 ? (
          <p className="text-xs text-slate-500">No open conferences at the moment.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {conferences.map((conf) => (
              <div
                key={conf._id}
                className="flex items-center justify-between gap-3 p-3 rounded bg-slate-50 border border-slate-200"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-navy-900">{conf.acronym}</p>
                  <p className="text-xs text-slate-600 truncate">{conf.title}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-semibold text-slate-900 tabular-nums">
                    {formatDate(conf.deadlines?.submission)}
                  </p>
                  <p className="text-[11px] text-amber-700 font-medium">
                    {daysRemainingLabel(conf.deadlines?.submission)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* My Submissions Table */}
      <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-navy-700" />
          My Submissions ({filteredSubmissions.length})
        </h2>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter submissions by status"
          className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700"
        >
          <option value="all">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="accepted">Accepted</option>
          <option value="accepted_with_revision">Accepted w/ Revision</option>
          <option value="rejected">Rejected</option>
          <option value="withdrawn">Withdrawn</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filteredSubmissions}
        loading={loading}
        emptyTitle="No submissions found"
        emptyDescription="Submit your first manuscript to an open academic conference."
      />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye } from 'lucide-react';
import { submissionService } from '../../services/submissionService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { formatDate } from '../../utils/formatters';

export default function SubmissionListPage() {
  const { activeUser } = useDemoRole();
  const [submissions, setSubmissions] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    submissionService
      .getAll({
        mine: 'true',
        search: search || undefined,
        status: status !== 'all' ? status : undefined,
      })
      .then((list) => {
        if (active) setSubmissions(list || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeUser?._id, search, status]);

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
          <p className="text-xs text-slate-500 mt-0.5">
            {(row.authors || []).map((a) => a.name).join(', ')}
          </p>
        </div>
      ),
    },
    {
      key: 'conference',
      header: 'Conference',
      render: (row) => <span className="text-xs font-medium">{row.conference?.acronym}</span>,
    },
    {
      key: 'track',
      header: 'Track',
      render: (row) => <span className="text-xs text-slate-600">{row.track}</span>,
    },
    {
      key: 'submittedAt',
      header: 'Date',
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
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-navy-800 bg-navy-50 hover:bg-navy-100 rounded border border-navy-200"
        >
          <Eye className="w-3.5 h-3.5" />
          View
        </Link>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="My Submissions"
        subtitle="Manage drafts, active peer-review submissions, revisions, and published decisions."
        breadcrumbs={[
          { label: 'Author', to: '/dashboard/author' },
          { label: 'My Submissions' },
        ]}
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

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by submission ID, title, or track..."
          className="flex-1"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-700"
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

      <DataTable columns={columns} data={submissions} loading={loading} />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Users, Scale } from 'lucide-react';
import { submissionService } from '../../services/submissionService';
import { conferenceService } from '../../services/conferenceService';
import PageHeader from '../../components/common/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';

export default function PaperManagementPage() {
  const [submissions, setSubmissions] = useState([]);
  const [conferences, setConferences] = useState([]);
  const [search, setSearch] = useState('');
  const [conferenceId, setConferenceId] = useState('all');
  const [track, setTrack] = useState('all');
  const [status, setStatus] = useState('all');
  const [reviewStatus, setReviewStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    conferenceService.getAll().then((list) => setConferences(list || []));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    submissionService
      .getAll({
        search: search || undefined,
        conferenceId: conferenceId !== 'all' ? conferenceId : undefined,
        track: track !== 'all' ? track : undefined,
        status: status !== 'all' ? status : undefined,
        reviewStatus: reviewStatus !== 'all' ? reviewStatus : undefined,
      })
      .then((list) => {
        if (active) setSubmissions(list || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, conferenceId, track, status, reviewStatus]);

  const allTracks = Array.from(new Set(submissions.map((s) => s.track).filter(Boolean)));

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
      header: 'Paper Title & Authors',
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
      header: 'Conference / Track',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-800">{row.conference?.acronym}</p>
          <p className="text-slate-500">{row.track}</p>
        </div>
      ),
    },
    {
      key: 'reviewers',
      header: 'Assigned Reviewers',
      render: (row) => (
        <div className="text-xs space-y-1">
          {(row.assignments || []).length === 0 ? (
            <span className="text-slate-400">None assigned</span>
          ) : (
            row.assignments.map((a) => (
              <div key={a._id} className="flex items-center gap-1.5">
                <span className="text-slate-700">{a.reviewer?.name}</span>
                <StatusBadge status={a.reviewStatus} />
              </div>
            ))
          )}
        </div>
      ),
    },
    {
      key: 'progress',
      header: 'Review Status',
      render: (row) => (
        <div className="text-xs space-y-1">
          <StatusBadge status={row.reviewProgress?.status} />
          <p className="text-slate-500 tabular-nums">
            {row.reviewProgress?.completedCount || 0}/{row.reviewProgress?.assignedCount || 0} done
            {row.reviewProgress?.averageScore ? ` · Avg ${row.reviewProgress.averageScore}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Paper Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Link
            to={`/dashboard/author/submissions/${row._id}`}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded"
          >
            <Eye className="w-3.5 h-3.5" />
            Inspect
          </Link>
          {row.status !== 'draft' && row.status !== 'withdrawn' && (
            <Link
              to={`/dashboard/chair/assignments?submissionId=${row._id}`}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-navy-50 hover:bg-navy-100 text-navy-800 border border-navy-200 rounded"
            >
              <Users className="w-3.5 h-3.5" />
              Assign
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Paper Management"
        subtitle="Search submissions, inspect assigned reviewers, and track review completion."
        breadcrumbs={[
          { label: 'Chair', to: '/dashboard/chair' },
          { label: 'Paper Management' },
        ]}
        actions={
          <div className="flex gap-2">
            <Link
              to="/dashboard/chair/assignments"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-md text-slate-800 hover:bg-slate-50"
            >
              <Users className="w-3.5 h-3.5" />
              Reviewer Assignment
            </Link>
            <Link
              to="/dashboard/chair/decisions"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-navy-900 text-white rounded-md hover:bg-navy-800"
            >
              <Scale className="w-3.5 h-3.5" />
              Decision Desk
            </Link>
          </div>
        }
      />

      <div className="bg-white border border-slate-200 rounded-md p-4 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Title, ID, or author..."
          className="lg:col-span-2"
        />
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
        <select
          value={track}
          onChange={(e) => setTrack(e.target.value)}
          className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
        >
          <option value="all">All Tracks</option>
          {allTracks.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
          >
            <option value="all">All Paper Status</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="accepted">Accepted</option>
            <option value="accepted_with_revision">Revision</option>
            <option value="rejected">Rejected</option>
          </select>
          <select
            value={reviewStatus}
            onChange={(e) => setReviewStatus(e.target.value)}
            className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
          >
            <option value="all">All Review Status</option>
            <option value="unassigned">Unassigned</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      <DataTable columns={columns} data={submissions} loading={loading} />
    </div>
  );
}

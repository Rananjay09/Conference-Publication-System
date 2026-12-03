import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Users, Scale, FileText, ArrowRight } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { submissionService } from '../../services/submissionService';
import PageHeader from '../../components/common/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';

export default function ChairDashboard() {
  const [report, setReport] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      adminService.getReportsOverview(),
      submissionService.getAll(),
    ])
      .then(([rep, subs]) => {
        if (!active) return;
        setReport(rep);
        setSubmissions(subs || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const s = report?.summary || {};
  const filteredSubs = submissions.filter((sub) => {
    const matchesStatus = statusFilter === 'all' || sub.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      sub.submissionId.toLowerCase().includes(q) ||
      sub.title.toLowerCase().includes(q) ||
      (sub.authors || []).some((a) => a.name.toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  const columns = [
    {
      key: 'submissionId',
      header: 'ID',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-navy-900 whitespace-nowrap">
          {row.submissionId}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Paper & Authors',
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
      key: 'track',
      header: 'Track',
      render: (row) => <span className="text-xs text-slate-600">{row.track}</span>,
    },
    {
      key: 'reviewProgress',
      header: 'Reviews',
      render: (row) => (
        <span className="text-xs tabular-nums text-slate-700">
          {row.reviewProgress?.completedCount || 0} / {row.reviewProgress?.assignedCount || 0}
        </span>
      ),
    },
    {
      key: 'avg',
      header: 'Avg Score',
      render: (row) => (
        <span className="text-xs font-semibold text-navy-900 tabular-nums">
          {row.reviewProgress?.averageScore ?? '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Conference Chair Dashboard"
        subtitle="Oversee submissions, monitor peer review completion, and coordinate editorial decisions."
        breadcrumbs={[{ label: 'Workspace' }, { label: 'Chair Dashboard' }]}
        actions={
          <div className="flex gap-2">
            <Link
              to="/dashboard/chair/assignments"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-md"
            >
              <Users className="w-3.5 h-3.5" />
              Assign Reviewers
            </Link>
            <Link
              to="/dashboard/chair/decisions"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
            >
              <Scale className="w-3.5 h-3.5" />
              Decision Desk
            </Link>
          </div>
        }
      />

      {/* Chair KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Submissions</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {s.totalSubmissions ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Pending Reviews</p>
          <p className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {s.pendingReviews ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Reviews Done</p>
          <p className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
            {s.completedReviews ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Accepted</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {s.acceptedPapers ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Rejected</p>
          <p className="text-2xl font-bold text-red-700 mt-1 tabular-nums">
            {s.rejectedPapers ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase">Awaiting Decision</p>
          <p className="text-2xl font-bold text-navy-900 mt-1 tabular-nums">
            {s.awaitingDecision ?? 0}
          </p>
        </div>
      </div>

      {/* Status Distribution Chart & Reviewer Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-md p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            Submission Status Distribution
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report?.statusDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#16325c" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-md p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Reviewer Workload</h2>
            <Link
              to="/dashboard/chair/assignments"
              className="text-xs font-medium text-navy-800 hover:underline inline-flex items-center gap-1"
            >
              Manage <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
            {(report?.reviewerWorkload || []).map((rw) => (
              <div key={rw.reviewerId} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-slate-800">{rw.name}</p>
                  <p className="text-slate-500">{rw.affiliation}</p>
                </div>
                <div className="text-right tabular-nums">
                  <span className="font-semibold text-navy-900">{rw.assigned} assigned</span>
                  <p className="text-[11px] text-slate-500">
                    {rw.completed} done · {rw.pending} pending
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Paper Search Table */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-navy-700" />
          Submissions Overview ({filteredSubs.length})
        </h2>
        <div className="flex gap-2">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search ID, title, or author..."
            className="w-60"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
          >
            <option value="all">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="accepted">Accepted</option>
            <option value="accepted_with_revision">Accepted w/ Revision</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <DataTable columns={columns} data={filteredSubs} loading={loading} />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import PageHeader from '../../components/common/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import DataTable from '../../components/common/DataTable';
import { formatDate } from '../../utils/formatters';

const ACTIVITIES = [
  'all',
  'PAPER_SUBMITTED',
  'PAPER_UPDATED',
  'MANUSCRIPT_UPLOADED',
  'PAPER_WITHDRAWN',
  'REVIEWER_ASSIGNED',
  'CONFLICT_DECLARED',
  'REVIEW_SUBMITTED',
  'DECISION_PUBLISHED',
  'CONFERENCE_CREATED',
  'CONFERENCE_UPDATED',
  'USER_ROLE_UPDATED',
  'DATA_EXPORTED_CSV',
];

export default function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [activity, setActivity] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminService
      .getAuditLogs({
        search: search || undefined,
        activity: activity !== 'all' ? activity : undefined,
      })
      .then((list) => {
        if (active) setLogs(list || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, activity]);

  const columns = [
    {
      key: 'activity',
      header: 'Activity',
      render: (row) => (
        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-navy-900 whitespace-nowrap">
          {row.activity}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'User',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-900">{row.actorName}</p>
          <p className="text-slate-500 capitalize">{row.actorRole}</p>
        </div>
      ),
    },
    {
      key: 'target',
      header: 'Related Conference / Paper',
      render: (row) => (
        <span className="text-xs font-medium text-navy-800 whitespace-nowrap">
          {row.submission?.submissionId || row.conference?.acronym || row.targetLabel || '—'}
        </span>
      ),
    },
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (row) => (
        <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          {formatDate(row.createdAt, true)}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      render: (row) => <span className="text-xs text-slate-700">{row.description}</span>,
    },
  ];

  return (
    <div>
      <PageHeader
        title="System Audit Logs"
        subtitle="Immutable compliance log of submissions, manuscript uploads, reviewer assignments, decisions, and role updates."
        breadcrumbs={[
          { label: 'Admin', to: '/dashboard/admin' },
          { label: 'Audit Logs' },
        ]}
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by user, paper ID, or description..."
          className="flex-1"
        />
        <select
          value={activity}
          onChange={(e) => setActivity(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
        >
          {ACTIVITIES.map((act) => (
            <option key={act} value={act}>
              {act === 'all' ? 'All Activities' : act}
            </option>
          ))}
        </select>
      </div>

      <DataTable columns={columns} data={logs} loading={loading} />
    </div>
  );
}

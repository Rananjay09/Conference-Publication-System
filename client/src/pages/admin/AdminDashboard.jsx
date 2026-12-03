import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCog, History, CalendarPlus, ArrowRight } from 'lucide-react';
import { adminService } from '../../services/adminService';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import { formatDate } from '../../utils/formatters';

export default function AdminDashboard() {
  const [report, setReport] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([adminService.getReportsOverview(), adminService.getAuditLogs({ limit: 8 })])
      .then(([rep, logList]) => {
        if (!active) return;
        setReport(rep);
        setLogs(logList || []);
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

  const columns = [
    {
      key: 'createdAt',
      header: 'Timestamp',
      render: (row) => (
        <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          {formatDate(row.createdAt, true)}
        </span>
      ),
    },
    {
      key: 'activity',
      header: 'Activity',
      render: (row) => (
        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-navy-900">
          {row.activity}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'User',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{row.actorName}</p>
          <p className="text-slate-400 capitalize">{row.actorRole}</p>
        </div>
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
        title="Administrator Dashboard"
        subtitle="System-level oversight of user accounts, role permissions, conferences, and audit logs."
        breadcrumbs={[{ label: 'Workspace' }, { label: 'Admin Dashboard' }]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to="/dashboard/admin/users"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-md"
            >
              <UserCog className="w-3.5 h-3.5" />
              Manage Users
            </Link>
            <Link
              to="/dashboard/admin/audit-logs"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
            >
              <History className="w-3.5 h-3.5" />
              Full Audit Log
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Total Users</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{s.totalUsers ?? 0}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Active Accounts</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {s.activeUsers ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Conferences</p>
          <p className="text-2xl font-bold text-navy-900 mt-1 tabular-nums">
            {s.totalConferences ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Total Papers</p>
          <p className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
            {s.totalSubmissions ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-4">
          <p className="text-xs font-medium text-slate-500 uppercase">Submitted Reviews</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {s.submittedReviewsCount ?? 0}
          </p>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
          <History className="w-4 h-4 text-navy-700" />
          Recent System Activity
        </h2>
        <div className="flex gap-4">
          <Link
            to="/dashboard/organizer/conferences"
            className="text-xs font-medium text-navy-800 hover:underline inline-flex items-center gap-1"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            Conferences
          </Link>
          <Link
            to="/dashboard/admin/audit-logs"
            className="text-xs font-medium text-navy-800 hover:underline inline-flex items-center gap-1"
          >
            View all logs <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <DataTable columns={columns} data={logs} loading={loading} />
    </div>
  );
}

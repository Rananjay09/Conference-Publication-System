import { useCallback, useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';

export default function UserManagementPage() {
  const { showToast } = useDemoRole();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [toggleTarget, setToggleTarget] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminService.getUsers({
        search: search || undefined,
        role: roleFilter !== 'all' ? roleFilter : undefined,
      });
      setUsers(list || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, showToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      const res = await adminService.updateUserRole(userId, newRole);
      showToast(res.message);
      await loadUsers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleConfirmStatusToggle = async () => {
    if (!toggleTarget) return;
    try {
      const res = await adminService.updateUserStatus(
        toggleTarget._id,
        !toggleTarget.isActive
      );
      showToast(res.message);
      setToggleTarget(null);
      await loadUsers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'User & Email',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">
            {row.name}{' '}
            {row.isDemoProfile && (
              <span className="ml-1 px-1.5 py-0.5 text-[10px] bg-navy-50 text-navy-800 border border-navy-200 rounded">
                Demo Profile
              </span>
            )}
          </p>
          <p className="text-xs text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'affiliation',
      header: 'Affiliation',
      render: (row) => <span className="text-xs text-slate-700">{row.affiliation}</span>,
    },
    {
      key: 'interests',
      header: 'Research Interests',
      render: (row) => (
        <div className="flex flex-wrap gap-1 max-w-xs">
          {(row.researchInterests || []).slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="px-1.5 py-0.5 text-[10px] bg-slate-100 border border-slate-200 rounded text-slate-700"
            >
              {tag}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Assigned Role',
      render: (row) => (
        <select
          value={row.role}
          onChange={(e) => handleRoleChange(row._id, e.target.value)}
          aria-label={`Change role for ${row.name}`}
          className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded font-medium"
        >
          <option value="author">Author</option>
          <option value="reviewer">Reviewer</option>
          <option value="chair">Conference Chair</option>
          <option value="organizer">Organizer</option>
          <option value="admin">Administrator</option>
        </select>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.isActive ? 'active' : 'inactive'} />,
    },
    {
      key: 'action',
      header: 'Account Action',
      render: (row) => (
        <button
          type="button"
          onClick={() => setToggleTarget(row)}
          className={`px-2.5 py-1 text-xs font-semibold rounded border ${
            row.isActive
              ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
          }`}
        >
          {row.isActive ? 'Deactivate' : 'Activate'}
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="User & Role Management"
        subtitle="Search institutional users, assign platform roles, and activate or deactivate accounts."
        breadcrumbs={[
          { label: 'Admin', to: '/dashboard/admin' },
          { label: 'Users' },
        ]}
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by name, email, affiliation, or research interest..."
          className="flex-1"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
        >
          <option value="all">All Roles</option>
          <option value="author">Author</option>
          <option value="reviewer">Reviewer</option>
          <option value="chair">Conference Chair</option>
          <option value="organizer">Organizer</option>
          <option value="admin">Administrator</option>
        </select>
      </div>

      <DataTable columns={columns} data={users} loading={loading} />

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.isActive ? 'Deactivate Account' : 'Activate Account'}
        message={`Are you sure you want to ${
          toggleTarget?.isActive ? 'deactivate' : 'activate'
        } the account for ${toggleTarget?.name} (${toggleTarget?.email})?`}
        confirmLabel={toggleTarget?.isActive ? 'Deactivate' : 'Activate'}
        variant={toggleTarget?.isActive ? 'danger' : 'primary'}
        onConfirm={handleConfirmStatusToggle}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
}

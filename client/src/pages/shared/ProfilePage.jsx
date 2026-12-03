import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useDemoRole } from '../../context/DemoRoleContext';
import PageHeader from '../../components/common/PageHeader';

export default function ProfilePage() {
  const { activeUser, activeRole, refreshCurrentProfile, showToast } = useDemoRole();
  const [form, setForm] = useState({
    name: '',
    affiliation: '',
    department: '',
    bio: '',
    researchInterests: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (activeUser) {
      setForm({
        name: activeUser.name || '',
        affiliation: activeUser.affiliation || '',
        department: activeUser.department || '',
        bio: activeUser.bio || '',
        researchInterests: (activeUser.researchInterests || []).join(', '),
      });
    }
  }, [activeUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminService.updateMyProfile(form);
      showToast(res.message);
      await refreshCurrentProfile();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Profile & Research Expertise"
        subtitle="Update your institutional affiliation and research keywords used for reviewer matching."
        breadcrumbs={[{ label: 'Workspace' }, { label: 'Profile' }]}
      />

      <form
        onSubmit={handleSubmit}
        className="max-w-2xl bg-white border border-slate-200 rounded-md p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Active Role
            </label>
            <input
              type="text"
              disabled
              value={activeRole.toUpperCase()}
              className="w-full px-3 py-2 text-sm bg-slate-100 border border-slate-200 rounded-md text-slate-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Institution / Affiliation
            </label>
            <input
              type="text"
              required
              value={form.affiliation}
              onChange={(e) => setForm({ ...form, affiliation: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
            <input
              type="text"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Research Interests / Expertise Keywords (comma-separated)
          </label>
          <input
            type="text"
            value={form.researchInterests}
            onChange={(e) => setForm({ ...form, researchInterests: e.target.value })}
            placeholder="Machine Learning, Neural Networks, Cybersecurity"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Used by the Program Chair reviewer recommendation engine to match papers to expertise.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Bio</label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}

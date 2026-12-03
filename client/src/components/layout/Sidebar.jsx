import { NavLink, Link } from 'react-router-dom';
import {
  BookOpenCheck,
  LayoutDashboard,
  FileText,
  Upload,
  ClipboardCheck,
  Users,
  Scale,
  CalendarPlus,
  BarChart3,
  ShieldAlert,
  History,
  UserCog,
  Globe,
  UserCircle,
  X,
} from 'lucide-react';
import { useDemoRole } from '../../context/DemoRoleContext';
import { ROLE_META } from '../../utils/formatters';

const ROLE_NAV = {
  author: [
    { label: 'Author Dashboard', to: '/dashboard/author', icon: LayoutDashboard, end: true },
    { label: 'My Submissions', to: '/dashboard/author/submissions', icon: FileText },
    { label: 'Submit New Paper', to: '/dashboard/author/submit', icon: Upload },
    { label: 'Author Profile', to: '/dashboard/profile', icon: UserCircle },
  ],
  reviewer: [
    { label: 'Reviewer Dashboard', to: '/dashboard/reviewer', icon: LayoutDashboard, end: true },
    { label: 'Assigned Papers', to: '/dashboard/reviewer/assignments', icon: ClipboardCheck },
    { label: 'Expertise & Profile', to: '/dashboard/profile', icon: UserCircle },
  ],
  chair: [
    { label: 'Chair Dashboard', to: '/dashboard/chair', icon: LayoutDashboard, end: true },
    { label: 'Paper Management', to: '/dashboard/chair/papers', icon: FileText },
    { label: 'Reviewer Assignment', to: '/dashboard/chair/assignments', icon: Users },
    { label: 'Decision Desk', to: '/dashboard/chair/decisions', icon: Scale },
    { label: 'Reports & CSV Export', to: '/dashboard/reports', icon: BarChart3 },
  ],
  organizer: [
    { label: 'Organizer Dashboard', to: '/dashboard/organizer', icon: LayoutDashboard, end: true },
    { label: 'Conferences & CFP', to: '/dashboard/organizer/conferences', icon: CalendarPlus },
    { label: 'Create Conference', to: '/dashboard/organizer/conferences/new', icon: CalendarPlus },
    { label: 'Reports & CSV Export', to: '/dashboard/reports', icon: BarChart3 },
  ],
  admin: [
    { label: 'Admin Dashboard', to: '/dashboard/admin', icon: LayoutDashboard, end: true },
    { label: 'User & Role Control', to: '/dashboard/admin/users', icon: UserCog },
    { label: 'Conference Records', to: '/dashboard/organizer/conferences', icon: CalendarPlus },
    { label: 'Audit Logs', to: '/dashboard/admin/audit-logs', icon: History },
    { label: 'System Reports', to: '/dashboard/reports', icon: BarChart3 },
  ],
};

export default function Sidebar({ mobileOpen, onClose }) {
  const { activeRole, activeUser } = useDemoRole();
  const links = ROLE_NAV[activeRole] || ROLE_NAV.author;

  const content = (
    <div className="flex flex-col h-full bg-navy-950 text-slate-200 w-64">
      <div className="h-16 px-4 flex items-center justify-between border-b border-navy-900">
        <Link to="/" className="flex items-center gap-2.5 text-white">
          <div className="w-8 h-8 rounded bg-navy-800 flex items-center justify-center">
            <BookOpenCheck className="w-4 h-4" />
          </div>
          <div className="leading-tight">
            <span className="text-sm font-bold block">CPS Academic</span>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
              {ROLE_META[activeRole]?.label} Desk
            </span>
          </div>
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1 text-slate-400 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="px-4 py-3 border-b border-navy-900 bg-navy-900/40">
        <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
          Active Profile
        </p>
        <p className="text-xs font-semibold text-white mt-0.5 truncate">
          {activeUser?.name || 'Loading...'}
        </p>
        <p className="text-[11px] text-slate-400 truncate">{activeUser?.affiliation || ''}</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Workspace Navigation">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-navy-700 text-white'
                    : 'text-slate-300 hover:bg-navy-900 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-navy-900 space-y-1">
        <Link
          to="/conferences"
          className="flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-slate-300 hover:bg-navy-900 hover:text-white"
        >
          <Globe className="w-4 h-4" />
          <span>Public Conference Portal</span>
        </Link>
        <div className="px-3 py-2 rounded bg-navy-900/60 border border-navy-800 text-[11px] text-slate-400 flex items-start gap-2">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <span>Demo Role Switcher active in top bar for evaluation.</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="relative z-10">{content}</div>
          <div className="flex-1 bg-slate-900/50" onClick={onClose} />
        </div>
      )}
    </>
  );
}

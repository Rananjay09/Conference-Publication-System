import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BookOpenCheck, Menu, X, LayoutDashboard, ChevronDown } from 'lucide-react';
import { useDemoRole } from '../../context/DemoRoleContext';
import { ROLE_META } from '../../utils/formatters';

export default function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const { activeRole, activeUser, profiles, switchRole } = useDemoRole();
  const navigate = useNavigate();

  const navItems = [
    { label: 'Home', to: '/' },
    { label: 'Conferences', to: '/conferences' },
    { label: 'Call for Papers', to: '/call-for-papers' },
    { label: 'About', to: '/about' },
    { label: 'Contact', to: '/contact' },
  ];

  const handleRoleSwitch = (roleKey) => {
    const dest = switchRole(roleKey);
    setRoleMenuOpen(false);
    setMobileOpen(false);
    navigate(dest);
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="bg-navy-950 text-slate-200 text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>Academic Conference Publication System (CPS) — Peer Review & Proceedings Portal</span>
          <span className="text-slate-300">
            Prototype Demo Mode · Active Role:{' '}
            <strong className="text-white">{ROLE_META[activeRole]?.label}</strong>
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded bg-navy-900 text-white flex items-center justify-center">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="text-base font-bold text-navy-950 tracking-tight block">CPS Portal</span>
            <span className="text-[11px] text-slate-500 block">Conference Publication System</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6" aria-label="Public Navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-navy-900 border-b-2 border-navy-800 pb-0.5'
                    : 'text-slate-600 hover:text-navy-800'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setRoleMenuOpen((o) => !o)}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-md"
            >
              <span>Demo Role: {ROLE_META[activeRole]?.label}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {roleMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-md shadow-lg py-1.5 z-50">
                <div className="px-3 py-2 border-b border-slate-100">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Prototype Demo Access Switcher
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Explore dashboards & permissions by role
                  </p>
                </div>
                {Object.entries(ROLE_META).map(([roleKey, meta]) => {
                  const p = profiles.find((prof) => prof.role === roleKey);
                  return (
                    <button
                      key={roleKey}
                      type="button"
                      onClick={() => handleRoleSwitch(roleKey)}
                      className={`w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex flex-col ${
                        activeRole === roleKey ? 'bg-navy-50 text-navy-900 font-semibold' : 'text-slate-700'
                      }`}
                    >
                      <span>
                        {meta.label} {p ? `— ${p.name}` : ''}
                      </span>
                      <span className="text-[11px] font-normal text-slate-500 truncate">
                        {meta.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            to={ROLE_META[activeRole]?.dashboardPath || '/dashboard/author'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-white rounded-md"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Open Workspace
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="md:hidden p-2 rounded-md text-slate-700 hover:bg-slate-100"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 text-sm font-medium text-slate-700 hover:text-navy-900"
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <p className="text-xs font-semibold text-slate-500 uppercase">Switch Demo Role</p>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(ROLE_META).map(([roleKey, meta]) => (
                <button
                  key={roleKey}
                  type="button"
                  onClick={() => handleRoleSwitch(roleKey)}
                  className={`px-2.5 py-1.5 text-xs rounded border text-left ${
                    activeRole === roleKey
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {meta.label}
                </button>
              ))}
            </div>
            <Link
              to={ROLE_META[activeRole]?.dashboardPath || '/dashboard/author'}
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center py-2 text-xs font-semibold bg-navy-900 text-white rounded-md"
            >
              Open {ROLE_META[activeRole]?.label} Workspace ({activeUser?.name || 'Demo'})
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

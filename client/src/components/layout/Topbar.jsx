import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Bell, ChevronDown, Menu, CheckCheck, UserCircle, MailCheck } from 'lucide-react';
import { useDemoRole } from '../../context/DemoRoleContext';
import { ROLE_META, formatDate } from '../../utils/formatters';

export default function Topbar({ onOpenMobileSidebar }) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  const {
    activeRole,
    activeUser,
    profiles,
    switchRole,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllRead,
  } = useDemoRole();

  const handleSwitchRole = (roleKey) => {
    const dest = switchRole(roleKey);
    setRoleOpen(false);
    navigate(dest);
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-md text-slate-600 hover:bg-slate-100"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
          <span className="px-2 py-0.5 rounded bg-navy-50 text-navy-900 font-semibold border border-navy-100">
            {ROLE_META[activeRole]?.label} View
          </span>
          <span className="text-slate-400">|</span>
          <span>Double-Blind Conference Publication Workflow</span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Demo Role Switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setRoleOpen((o) => !o);
              setNotifOpen(false);
              setProfileOpen(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-md"
          >
            <span className="hidden sm:inline text-slate-500">Demo Role:</span>
            <span className="font-semibold text-navy-900">{ROLE_META[activeRole]?.label}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </button>

          {roleOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-md shadow-lg py-1.5 z-50">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Demo Access / Role Switcher
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Prototype evaluation only — switches active user & restricted views
                </p>
              </div>
              {Object.entries(ROLE_META).map(([roleKey, meta]) => {
                const prof = profiles.find((p) => p.role === roleKey);
                return (
                  <button
                    key={roleKey}
                    type="button"
                    onClick={() => handleSwitchRole(roleKey)}
                    className={`w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex flex-col ${
                      activeRole === roleKey ? 'bg-navy-50 text-navy-900 font-semibold' : 'text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{meta.label}</span>
                      {prof && <span className="text-[11px] text-slate-500 font-normal">{prof.name}</span>}
                    </div>
                    <span className="text-[11px] text-slate-500 font-normal truncate mt-0.5">
                      {meta.description}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setRoleOpen(false);
              setProfileOpen(false);
            }}
            className="relative p-2 rounded-md text-slate-600 hover:bg-slate-100 border border-transparent hover:border-slate-200"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-md shadow-lg z-50 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <span className="text-xs font-semibold text-slate-800">
                  Notifications ({unreadCount} unread)
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-navy-700 hover:text-navy-900"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    No notifications for this role yet.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n._id}
                      type="button"
                      onClick={() => markNotificationRead(n._id)}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                        !n.isRead ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                        {!n.isRead && (
                          <span className="w-2 h-2 rounded-full bg-navy-700 shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-snug">{n.message}</p>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                        <span>{formatDate(n.createdAt, true)}</span>
                        {n.emailDelivery?.sent && (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <MailCheck className="w-3 h-3" />
                            Email logged
                          </span>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
              setRoleOpen(false);
            }}
            className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-md hover:bg-slate-100 border border-slate-200"
          >
            <div className="w-6 h-6 rounded-full bg-navy-900 text-white text-[11px] font-semibold flex items-center justify-center">
              {(activeUser?.name || 'U')
                .split(' ')
                .map((w) => w[0])
                .slice(0, 2)
                .join('')}
            </div>
            <span className="hidden md:inline text-xs font-medium text-slate-800 max-w-[130px] truncate">
              {activeUser?.name || 'Demo User'}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-md shadow-lg py-1.5 z-50 text-xs">
              <div className="px-3.5 py-2.5 border-b border-slate-100">
                <p className="font-semibold text-slate-900">{activeUser?.name}</p>
                <p className="text-slate-500 truncate">{activeUser?.email}</p>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                  {activeUser?.affiliation}
                </p>
              </div>
              <Link
                to="/dashboard/profile"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50"
              >
                <UserCircle className="w-4 h-4 text-slate-400" />
                Edit Profile & Expertise
              </Link>
              <Link
                to="/"
                onClick={() => setProfileOpen(false)}
                className="block px-3.5 py-2 text-slate-700 hover:bg-slate-50"
              >
                Return to Public Homepage
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

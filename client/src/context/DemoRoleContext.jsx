import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { adminService } from '../services/adminService';
import { setApiDemoContext } from '../services/apiClient';
import { ROLE_META } from '../utils/formatters';

const DemoRoleContext = createContext(null);

const STORAGE_KEY = 'cps_demo_role_state';

export const DemoRoleProvider = ({ children }) => {
  const saved = (() => {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  })();

  const [profiles, setProfiles] = useState([]);
  const [activeRole, setActiveRole] = useState(saved.role || 'author');
  const [activeUser, setActiveUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3800 ? null : prev));
    }, 4000);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await adminService.getNotifications();
      setNotifications(res.data || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // Silently ignore when backend is waking up
    }
  }, []);

  const loadProfiles = useCallback(async () => {
    setLoadingProfiles(true);
    try {
      const list = await adminService.getDemoProfiles();
      setProfiles(list);
      const matched = list.find((p) => p.role === activeRole) || list[0] || null;
      if (matched) {
        setActiveUser(matched);
        setApiDemoContext({ role: matched.role, userId: matched._id });
      }
    } catch (err) {
      console.error('Failed to load demo profiles:', err.message);
    } finally {
      setLoadingProfiles(false);
    }
  }, [activeRole]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  useEffect(() => {
    if (activeUser?._id) {
      refreshNotifications();
    }
  }, [activeUser?._id, refreshNotifications]);

  const switchRole = useCallback(
    (newRole) => {
      const targetRole = ROLE_META[newRole] ? newRole : 'author';
      const matched = profiles.find((p) => p.role === targetRole) || null;
      setActiveRole(targetRole);
      setActiveUser(matched);
      setApiDemoContext({ role: targetRole, userId: matched?._id || '' });
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ role: targetRole }));
      showToast(`Switched demo profile to ${ROLE_META[targetRole].label} (${matched?.name || targetRole})`, 'info');
      return ROLE_META[targetRole].dashboardPath;
    },
    [profiles, showToast]
  );

  const markNotificationRead = useCallback(
    async (id) => {
      await adminService.markNotificationRead(id);
      await refreshNotifications();
    },
    [refreshNotifications]
  );

  const markAllRead = useCallback(async () => {
    await adminService.markAllNotificationsRead();
    await refreshNotifications();
  }, [refreshNotifications]);

  const refreshCurrentProfile = useCallback(async () => {
    const list = await adminService.getDemoProfiles();
    setProfiles(list);
    const matched = list.find((p) => p.role === activeRole) || null;
    if (matched) setActiveUser(matched);
  }, [activeRole]);

  return (
    <DemoRoleContext.Provider
      value={{
        profiles,
        activeRole,
        activeUser,
        loadingProfiles,
        switchRole,
        notifications,
        unreadCount,
        refreshNotifications,
        markNotificationRead,
        markAllRead,
        refreshCurrentProfile,
        toast,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </DemoRoleContext.Provider>
  );
};

export const useDemoRole = () => {
  const ctx = useContext(DemoRoleContext);
  if (!ctx) throw new Error('useDemoRole must be used inside DemoRoleProvider');
  return ctx;
};

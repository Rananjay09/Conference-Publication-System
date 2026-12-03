const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { requireRoles } = require('../middleware/demoRoleMiddleware');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

// Demo role switcher profiles (publicly available for prototype switching)
router.get('/demo/profiles', adminController.getDemoProfiles);

// Current user profile update (FR-01.4 / FR-04.3)
router.put('/users/profile', adminController.updateMyProfile);

// Admin User & Role Management
router.get('/users', requireRoles('admin', 'chair', 'organizer'), adminController.getUsers);
router.put(
  '/users/:id/role',
  requireRoles('admin'),
  [body('role').notEmpty().withMessage('Role is required')],
  validateRequest,
  adminController.updateUserRole
);
router.patch(
  '/users/:id/status',
  requireRoles('admin'),
  [body('isActive').isBoolean().withMessage('isActive boolean is required')],
  validateRequest,
  adminController.updateUserStatus
);

// Reports & CSV Export
router.get('/reports/overview', adminController.getReportsOverview);
router.get(
  '/reports/export',
  requireRoles('chair', 'organizer', 'admin'),
  adminController.exportConferenceCsv
);

// Audit Logs
router.get(
  '/audit-logs',
  requireRoles('admin', 'chair', 'organizer'),
  adminController.getAuditLogs
);

module.exports = router;

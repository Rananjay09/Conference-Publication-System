const express = require('express');
const { body } = require('express-validator');
const collaborationController = require('../controllers/collaborationController');
const { requireRoles } = require('../middleware/demoRoleMiddleware');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

// Conflicts of Interest
router.get('/conflicts', collaborationController.getConflicts);
router.post(
  '/conflicts',
  requireRoles('reviewer', 'chair', 'admin'),
  [
    body('submissionId').notEmpty().withMessage('Submission ID is required'),
    body('reason').trim().notEmpty().withMessage('Conflict reason is required'),
  ],
  validateRequest,
  collaborationController.declareConflict
);
router.patch(
  '/conflicts/:id/resolve',
  requireRoles('chair', 'admin'),
  collaborationController.resolveConflict
);

// Confidential Program Committee Discussion
router.get('/discussions/:submissionId', collaborationController.getDiscussionMessages);
router.post(
  '/discussions',
  requireRoles('reviewer', 'chair', 'organizer', 'admin'),
  [
    body('submissionId').notEmpty().withMessage('Submission ID is required'),
    body('message').trim().notEmpty().withMessage('Message cannot be empty'),
  ],
  validateRequest,
  collaborationController.postDiscussionMessage
);

// Author Rebuttals
router.get('/rebuttals/:submissionId', collaborationController.getRebuttals);
router.post(
  '/rebuttals',
  requireRoles('author', 'chair', 'admin'),
  [
    body('submissionId').notEmpty().withMessage('Submission ID is required'),
    body('content').trim().notEmpty().withMessage('Rebuttal content is required'),
  ],
  validateRequest,
  collaborationController.submitRebuttal
);

// Notifications
router.get('/notifications', collaborationController.getNotifications);
router.patch('/notifications/read-all', collaborationController.markAllNotificationsRead);
router.patch('/notifications/:id/read', collaborationController.markNotificationRead);

module.exports = router;

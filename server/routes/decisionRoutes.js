const express = require('express');
const { body } = require('express-validator');
const decisionController = require('../controllers/decisionController');
const { requireRoles } = require('../middleware/demoRoleMiddleware');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router.get('/', requireRoles('chair', 'organizer', 'admin'), decisionController.getDecisions);

router.post(
  '/',
  requireRoles('chair', 'admin'),
  [
    body('submissionId').notEmpty().withMessage('Submission ID is required'),
    body('outcome')
      .isIn(['accepted', 'rejected', 'accepted_with_revision'])
      .withMessage('Valid decision outcome is required'),
  ],
  validateRequest,
  decisionController.makeDecision
);

router.patch(
  '/:id/publish',
  requireRoles('chair', 'admin'),
  decisionController.publishDecision
);

router.post(
  '/bulk-notify',
  requireRoles('chair', 'admin'),
  decisionController.bulkNotifyDecisions
);

module.exports = router;

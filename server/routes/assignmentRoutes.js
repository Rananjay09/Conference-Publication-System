const express = require('express');
const { body } = require('express-validator');
const assignmentController = require('../controllers/assignmentController');
const { requireRoles } = require('../middleware/demoRoleMiddleware');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router.get('/', assignmentController.getAssignments);
router.get(
  '/recommendations/:submissionId',
  requireRoles('chair', 'organizer', 'admin'),
  assignmentController.getRecommendedReviewers
);

router.post(
  '/',
  requireRoles('chair', 'admin'),
  [
    body('submissionId').notEmpty().withMessage('Submission ID is required'),
    body('reviewerId').notEmpty().withMessage('Reviewer ID is required'),
  ],
  validateRequest,
  assignmentController.assignReviewer
);

router.put(
  '/:id',
  requireRoles('chair', 'admin'),
  [body('newReviewerId').notEmpty().withMessage('Replacement reviewer ID is required')],
  validateRequest,
  assignmentController.reassignReviewer
);

router.delete(
  '/:id',
  requireRoles('chair', 'admin'),
  assignmentController.removeAssignment
);

router.post(
  '/:id/respond',
  requireRoles('reviewer', 'chair', 'admin'),
  [body('response').isIn(['accepted', 'declined']).withMessage('Invalid response')],
  validateRequest,
  assignmentController.respondToAssignment
);

module.exports = router;

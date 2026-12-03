const express = require('express');
const { body } = require('express-validator');
const reviewController = require('../controllers/reviewController');
const { requireRoles } = require('../middleware/demoRoleMiddleware');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router.get('/', reviewController.getReviews);
router.get('/:id', reviewController.getReviewById);

router.post(
  '/',
  requireRoles('reviewer', 'chair', 'admin'),
  [
    body('scores').isObject().withMessage('Review scores object is required'),
    body('recommendation').notEmpty().withMessage('Overall recommendation is required'),
    body('strengths').trim().notEmpty().withMessage('Strengths field is required'),
    body('weaknesses').trim().notEmpty().withMessage('Weaknesses field is required'),
    body('detailedComments').trim().notEmpty().withMessage('Detailed comments are required'),
  ],
  validateRequest,
  reviewController.saveOrUpdateReview
);

router.put(
  '/:id',
  requireRoles('reviewer', 'chair', 'admin'),
  reviewController.saveOrUpdateReview
);

router.patch(
  '/:id/submit',
  requireRoles('reviewer', 'chair', 'admin'),
  reviewController.submitFinalReview
);

router.patch(
  '/:id/reopen',
  requireRoles('chair', 'admin'),
  reviewController.reopenReview
);

module.exports = router;

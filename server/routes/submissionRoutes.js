const express = require('express');
const { body } = require('express-validator');
const submissionController = require('../controllers/submissionController');
const { uploadManuscript } = require('../middleware/uploadMiddleware');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router.get('/', submissionController.getSubmissions);
router.get('/:id', submissionController.getSubmissionById);

router.post(
  '/',
  uploadManuscript.single('manuscript'),
  [
    body('title').trim().notEmpty().withMessage('Paper title is required'),
    body('abstract').trim().notEmpty().withMessage('Abstract is required'),
    body('track').trim().notEmpty().withMessage('Research track is required'),
  ],
  validateRequest,
  submissionController.createSubmission
);

router.put('/:id', submissionController.updateSubmission);
router.patch('/:id/withdraw', submissionController.withdrawSubmission);
router.post(
  '/:id/upload',
  uploadManuscript.single('manuscript'),
  submissionController.uploadSubmissionManuscript
);

module.exports = router;

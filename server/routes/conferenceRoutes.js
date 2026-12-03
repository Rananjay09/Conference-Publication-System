const express = require('express');
const { body } = require('express-validator');
const conferenceController = require('../controllers/conferenceController');
const { requireRoles } = require('../middleware/demoRoleMiddleware');
const validateRequest = require('../middleware/validateRequest');

const router = express.Router();

router.get('/', conferenceController.getConferences);
router.get('/:id', conferenceController.getConferenceById);

router.post(
  '/',
  requireRoles('organizer', 'chair', 'admin'),
  [
    body('title').trim().notEmpty().withMessage('Conference title is required'),
    body('acronym').trim().notEmpty().withMessage('Conference acronym is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('institution').trim().notEmpty().withMessage('Institution is required'),
    body('venue').trim().notEmpty().withMessage('Venue is required'),
    body('startDate').notEmpty().withMessage('Start date is required'),
    body('endDate').notEmpty().withMessage('End date is required'),
  ],
  validateRequest,
  conferenceController.createConference
);

router.put(
  '/:id',
  requireRoles('organizer', 'chair', 'admin'),
  conferenceController.updateConference
);

router.patch(
  '/:id/status',
  requireRoles('organizer', 'chair', 'admin'),
  [body('status').notEmpty().withMessage('Status is required')],
  validateRequest,
  conferenceController.updateConferenceStatus
);

module.exports = router;

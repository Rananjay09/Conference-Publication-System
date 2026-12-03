const Conference = require('../models/Conference');
const Submission = require('../models/Submission');
const ReviewerAssignment = require('../models/ReviewerAssignment');
const { recordAuditLog } = require('../utils/auditLogger');

const getConferences = async (req, res, next) => {
  try {
    const { search, researchArea, status, timeframe } = req.query;
    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (researchArea && researchArea !== 'all') {
      query.researchAreas = { $in: [new RegExp(`^${researchArea}$`, 'i')] };
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: regex },
        { acronym: regex },
        { institution: regex },
        { venue: regex },
        { researchAreas: regex },
      ];
    }

    const now = new Date();
    if (timeframe === 'upcoming') {
      query.endDate = { $gte: now };
    } else if (timeframe === 'past') {
      query.endDate = { $lt: now };
    }

    const conferences = await Conference.find(query)
      .populate('organizer', 'name email affiliation')
      .populate('chair', 'name email affiliation')
      .sort({ isFeatured: -1, startDate: 1 })
      .lean();

    const confIds = conferences.map((c) => c._id);
    const submissionCounts = await Submission.aggregate([
      { $match: { conference: { $in: confIds } } },
      {
        $group: {
          _id: '$conference',
          totalSubmissions: { $sum: 1 },
          acceptedCount: {
            $sum: {
              $cond: [{ $in: ['$status', ['accepted', 'accepted_with_revision']] }, 1, 0],
            },
          },
          underReviewCount: {
            $sum: { $cond: [{ $eq: ['$status', 'under_review'] }, 1, 0] },
          },
        },
      },
    ]);

    const countMap = new Map(submissionCounts.map((item) => [String(item._id), item]));

    const enriched = conferences.map((conf) => ({
      ...conf,
      stats: countMap.get(String(conf._id)) || {
        totalSubmissions: 0,
        acceptedCount: 0,
        underReviewCount: 0,
      },
    }));

    return res.json({ success: true, data: enriched });
  } catch (err) {
    return next(err);
  }
};

const getConferenceById = async (req, res, next) => {
  try {
    const conference = await Conference.findById(req.params.id)
      .populate('organizer', 'name email affiliation')
      .populate('chair', 'name email affiliation')
      .lean();

    if (!conference) {
      return res.status(404).json({ success: false, message: 'Conference not found.' });
    }

    const [totalSubmissions, completedReviews, totalAssignments] = await Promise.all([
      Submission.countDocuments({ conference: conference._id }),
      ReviewerAssignment.countDocuments({
        conference: conference._id,
        reviewStatus: 'completed',
      }),
      ReviewerAssignment.countDocuments({
        conference: conference._id,
        invitationStatus: { $ne: 'declined' },
      }),
    ]);

    return res.json({
      success: true,
      data: {
        ...conference,
        stats: {
          totalSubmissions,
          completedReviews,
          totalAssignments,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
};

const createConference = async (req, res, next) => {
  try {
    const payload = {
      ...req.body,
      organizer: req.body.organizer || req.currentUser?._id,
      chair: req.body.chair || req.currentUser?._id,
    };

    const conference = await Conference.create(payload);

    await recordAuditLog({
      activity: 'CONFERENCE_CREATED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Organizer',
      actorRole: req.currentRole,
      conference: conference._id,
      targetLabel: `${conference.acronym} — ${conference.title}`,
      description: `Created conference "${conference.title}" (${conference.acronym}) hosted at ${conference.venue}.`,
    });

    const populated = await Conference.findById(conference._id)
      .populate('organizer', 'name email affiliation')
      .populate('chair', 'name email affiliation')
      .lean();

    return res.status(201).json({
      success: true,
      message: 'Conference created successfully.',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

const updateConference = async (req, res, next) => {
  try {
    const conference = await Conference.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    )
      .populate('organizer', 'name email affiliation')
      .populate('chair', 'name email affiliation');

    if (!conference) {
      return res.status(404).json({ success: false, message: 'Conference not found.' });
    }

    await recordAuditLog({
      activity: 'CONFERENCE_UPDATED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Organizer',
      actorRole: req.currentRole,
      conference: conference._id,
      targetLabel: `${conference.acronym} — ${conference.title}`,
      description: `Updated conference details, tracks, or deadlines for ${conference.acronym}.`,
    });

    return res.json({
      success: true,
      message: 'Conference updated successfully.',
      data: conference,
    });
  } catch (err) {
    return next(err);
  }
};

const updateConferenceStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['draft', 'open', 'review', 'closed', 'archived'];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid conference status. Expected one of: ${allowed.join(', ')}`,
      });
    }

    const conference = await Conference.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    );

    if (!conference) {
      return res.status(404).json({ success: false, message: 'Conference not found.' });
    }

    await recordAuditLog({
      activity: 'CONFERENCE_STATUS_CHANGED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Organizer',
      actorRole: req.currentRole,
      conference: conference._id,
      targetLabel: `${conference.acronym}`,
      description: `Changed conference ${conference.acronym} status to "${status}".`,
    });

    return res.json({
      success: true,
      message: `Conference status updated to ${status}.`,
      data: conference,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getConferences,
  getConferenceById,
  createConference,
  updateConference,
  updateConferenceStatus,
};

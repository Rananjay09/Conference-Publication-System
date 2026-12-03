const ConflictOfInterest = require('../models/ConflictOfInterest');
const DiscussionMessage = require('../models/DiscussionMessage');
const Rebuttal = require('../models/Rebuttal');
const Notification = require('../models/Notification');
const Submission = require('../models/Submission');
const ReviewerAssignment = require('../models/ReviewerAssignment');
const User = require('../models/User');
const { recordAuditLog, createNotification } = require('../utils/auditLogger');

// --- Conflict of Interest ---
const getConflicts = async (req, res, next) => {
  try {
    const { submissionId, reviewerId, conferenceId, status } = req.query;
    const query = {};
    if (submissionId) query.submission = submissionId;
    if (reviewerId) query.reviewer = reviewerId;
    if (conferenceId) query.conference = conferenceId;
    if (status) query.status = status;

    const conflicts = await ConflictOfInterest.find(query)
      .populate('submission', 'submissionId title track')
      .populate('conference', 'acronym title')
      .populate('reviewer', 'name email affiliation')
      .populate('declaredBy', 'name role')
      .sort({ declaredAt: -1 })
      .lean();

    return res.json({ success: true, data: conflicts });
  } catch (err) {
    return next(err);
  }
};

const declareConflict = async (req, res, next) => {
  try {
    const { submissionId, reviewerId, conflictType, reason } = req.body;
    const targetReviewerId = reviewerId || req.currentUser?._id;

    const [submission, reviewer] = await Promise.all([
      Submission.findById(submissionId).populate('conference', 'acronym chair'),
      User.findById(targetReviewerId),
    ]);

    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }
    if (!reviewer) {
      return res.status(404).json({ success: false, message: 'Reviewer not found.' });
    }

    const conflict = await ConflictOfInterest.findOneAndUpdate(
      { submission: submission._id, reviewer: reviewer._id },
      {
        $set: {
          conference: submission.conference._id,
          declaredBy: req.currentUser?._id || reviewer._id,
          conflictType: conflictType || 'institutional',
          reason,
          status: 'active',
          declaredAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    // If reviewer already had a pending assignment on this paper, mark it declined due to COI
    await ReviewerAssignment.updateMany(
      { submission: submission._id, reviewer: reviewer._id, reviewStatus: { $ne: 'completed' } },
      {
        $set: {
          invitationStatus: 'declined',
          declineReason: `Conflict of interest declared: ${reason}`,
          respondedAt: new Date(),
        },
      }
    );

    await recordAuditLog({
      activity: 'CONFLICT_DECLARED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || reviewer.name,
      actorRole: req.currentRole,
      conference: submission.conference._id,
      submission: submission._id,
      targetLabel: submission.submissionId,
      description: `Declared ${conflictType || 'institutional'} conflict between ${reviewer.name} and ${submission.submissionId}: ${reason}.`,
    });

    if (submission.conference?.chair) {
      await createNotification({
        recipientId: submission.conference.chair,
        conferenceId: submission.conference._id,
        submissionId: submission._id,
        title: `COI Declared: ${submission.submissionId}`,
        message: `Conflict of interest recorded between ${reviewer.name} and "${submission.title}".`,
        type: 'system',
      });
    }

    const populated = await ConflictOfInterest.findById(conflict._id)
      .populate('reviewer', 'name email affiliation')
      .populate('submission', 'submissionId title')
      .lean();

    return res.status(201).json({
      success: true,
      message: 'Conflict of interest recorded.',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

const resolveConflict = async (req, res, next) => {
  try {
    const conflict = await ConflictOfInterest.findByIdAndUpdate(
      req.params.id,
      { $set: { status: 'resolved' } },
      { new: true }
    );
    if (!conflict) {
      return res.status(404).json({ success: false, message: 'Conflict record not found.' });
    }
    return res.json({ success: true, message: 'Conflict marked as resolved.', data: conflict });
  } catch (err) {
    return next(err);
  }
};

// --- Confidential PC Discussion ---
const getDiscussionMessages = async (req, res, next) => {
  try {
    if (req.currentRole === 'author') {
      return res.status(403).json({
        success: false,
        message: 'Confidential program committee discussions are not visible to authors.',
      });
    }

    const messages = await DiscussionMessage.find({ submission: req.params.submissionId })
      .populate('sender', 'name email role affiliation')
      .sort({ createdAt: 1 })
      .lean();

    return res.json({ success: true, data: messages });
  } catch (err) {
    return next(err);
  }
};

const postDiscussionMessage = async (req, res, next) => {
  try {
    const { submissionId, message, isInitiatedByChair } = req.body;
    const submission = await Submission.findById(submissionId);
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    const doc = await DiscussionMessage.create({
      submission: submission._id,
      sender: req.currentUser?._id,
      senderRole: req.currentRole === 'author' ? 'reviewer' : req.currentRole,
      visibility: 'pc_confidential',
      message,
      isInitiatedByChair: Boolean(isInitiatedByChair && req.currentRole === 'chair'),
    });

    await recordAuditLog({
      activity: 'DISCUSSION_POSTED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'PC Member',
      actorRole: req.currentRole,
      conference: submission.conference,
      submission: submission._id,
      targetLabel: submission.submissionId,
      description: `Posted confidential discussion note on ${submission.submissionId}.`,
    });

    const populated = await DiscussionMessage.findById(doc._id)
      .populate('sender', 'name email role affiliation')
      .lean();

    return res.status(201).json({
      success: true,
      message: 'Discussion message posted.',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

// --- Author Rebuttals ---
const getRebuttals = async (req, res, next) => {
  try {
    const rebuttals = await Rebuttal.find({ submission: req.params.submissionId })
      .populate('author', 'name email affiliation')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, data: rebuttals });
  } catch (err) {
    return next(err);
  }
};

const submitRebuttal = async (req, res, next) => {
  try {
    const { submissionId, content, addressedPoints } = req.body;
    const submission = await Submission.findById(submissionId).populate('conference', 'chair acronym');
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    if (!submission.rebuttalAllowed) {
      return res.status(400).json({
        success: false,
        message: 'Rebuttal period is closed for this submission.',
      });
    }

    const rebuttal = await Rebuttal.create({
      submission: submission._id,
      author: req.currentUser?._id || submission.primaryAuthor,
      content,
      addressedPoints: addressedPoints || '',
    });

    // Notify chair and assigned reviewers
    const assignments = await ReviewerAssignment.find({
      submission: submission._id,
      invitationStatus: 'accepted',
    }).lean();

    const notifyTargets = new Set(assignments.map((a) => String(a.reviewer)));
    if (submission.conference?.chair) {
      notifyTargets.add(String(submission.conference.chair));
    }

    for (const recipientId of notifyTargets) {
      await createNotification({
        recipientId,
        conferenceId: submission.conference?._id,
        submissionId: submission._id,
        title: `Author Rebuttal Received: ${submission.submissionId}`,
        message: `Authors of "${submission.title}" submitted a response to reviewer comments.`,
        type: 'rebuttal',
      });
    }

    await recordAuditLog({
      activity: 'REBUTTAL_SUBMITTED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Author',
      actorRole: req.currentRole,
      conference: submission.conference?._id,
      submission: submission._id,
      targetLabel: submission.submissionId,
      description: `Author submitted rebuttal for ${submission.submissionId}.`,
    });

    const populated = await Rebuttal.findById(rebuttal._id)
      .populate('author', 'name email affiliation')
      .lean();

    return res.status(201).json({
      success: true,
      message: 'Author rebuttal submitted successfully.',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

// --- Notifications ---
const getNotifications = async (req, res, next) => {
  try {
    if (!req.currentUser) {
      return res.json({ success: true, data: [], unreadCount: 0 });
    }
    const notifications = await Notification.find({ recipient: req.currentUser._id })
      .populate('conference', 'acronym')
      .populate('submission', 'submissionId title')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return res.json({ success: true, data: notifications, unreadCount });
  } catch (err) {
    return next(err);
  }
};

const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { $set: { isRead: true } },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    return res.json({ success: true, data: notification });
  } catch (err) {
    return next(err);
  }
};

const markAllNotificationsRead = async (req, res, next) => {
  try {
    if (req.currentUser) {
      await Notification.updateMany(
        { recipient: req.currentUser._id, isRead: false },
        { $set: { isRead: true } }
      );
    }
    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getConflicts,
  declareConflict,
  resolveConflict,
  getDiscussionMessages,
  postDiscussionMessage,
  getRebuttals,
  submitRebuttal,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};

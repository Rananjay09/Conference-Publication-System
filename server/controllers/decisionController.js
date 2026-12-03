const Submission = require('../models/Submission');
const Review = require('../models/Review');
const ReviewerAssignment = require('../models/ReviewerAssignment');
const Rebuttal = require('../models/Rebuttal');
const { calculateAveragePaperScore } = require('../utils/calculateReviewScore');
const { recordAuditLog, createNotification } = require('../utils/auditLogger');

const getDecisions = async (req, res, next) => {
  try {
    const { conferenceId, status } = req.query;
    const query = { status: { $ne: 'draft' } };
    if (conferenceId && conferenceId !== 'all') query.conference = conferenceId;
    if (status && status !== 'all') query.status = status;

    const submissions = await Submission.find(query)
      .populate('conference', 'title acronym deadlines')
      .populate('primaryAuthor', 'name email affiliation')
      .populate('decision.decidedBy', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    const subIds = submissions.map((s) => s._id);
    const [reviews, assignments, rebuttals] = await Promise.all([
      Review.find({ submission: { $in: subIds } })
        .populate('reviewer', 'name email affiliation')
        .lean(),
      ReviewerAssignment.find({
        submission: { $in: subIds },
        invitationStatus: { $ne: 'declined' },
      })
        .populate('reviewer', 'name email')
        .lean(),
      Rebuttal.find({ submission: { $in: subIds } })
        .populate('author', 'name')
        .lean(),
    ]);

    const reviewMap = new Map();
    for (const r of reviews) {
      const k = String(r.submission);
      if (!reviewMap.has(k)) reviewMap.set(k, []);
      reviewMap.get(k).push(r);
    }

    const assignMap = new Map();
    for (const a of assignments) {
      const k = String(a.submission);
      if (!assignMap.has(k)) assignMap.set(k, []);
      assignMap.get(k).push(a);
    }

    const rebuttalMap = new Map();
    for (const reb of rebuttals) {
      rebuttalMap.set(String(reb.submission), reb);
    }

    const enriched = submissions.map((sub) => {
      const k = String(sub._id);
      const subReviews = reviewMap.get(k) || [];
      const subAssigns = assignMap.get(k) || [];
      const submittedReviews = subReviews.filter((r) => r.status === 'submitted');
      const avgScore = calculateAveragePaperScore(subReviews);

      return {
        ...sub,
        reviews: subReviews,
        assignments: subAssigns,
        rebuttal: rebuttalMap.get(k) || null,
        reviewSummary: {
          totalAssigned: subAssigns.length,
          completedCount: submittedReviews.length,
          averageScore: avgScore,
          recommendations: submittedReviews.map((r) => r.recommendation),
        },
      };
    });

    return res.json({ success: true, data: enriched });
  } catch (err) {
    return next(err);
  }
};

const makeDecision = async (req, res, next) => {
  try {
    const { submissionId, outcome, remarks, publishImmediately } = req.body;
    const allowed = ['accepted', 'rejected', 'accepted_with_revision'];
    if (!allowed.includes(outcome)) {
      return res.status(400).json({
        success: false,
        message: `Decision outcome must be one of: ${allowed.join(', ')}`,
      });
    }

    const submission = await Submission.findById(submissionId).populate('conference', 'acronym');
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    if (submission.status === 'withdrawn') {
      return res.status(400).json({
        success: false,
        message: 'Cannot record a decision for a withdrawn submission.',
      });
    }

    if (submission.decision?.isPublished) {
      return res.status(400).json({
        success: false,
        message: 'A final decision has already been published for this submission.',
      });
    }

    const reviews = await Review.find({ submission: submission._id }).lean();
    const avgScore = calculateAveragePaperScore(reviews);

    submission.decision = {
      outcome,
      remarks: remarks || '',
      averageScore: avgScore,
      decidedBy: req.currentUser?._id,
      decidedAt: new Date(),
      isPublished: Boolean(publishImmediately),
    };

    if (publishImmediately) {
      submission.status = outcome;
    }

    await submission.save();

    await recordAuditLog({
      activity: publishImmediately ? 'DECISION_PUBLISHED' : 'DECISION_SAVED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Conference Chair',
      actorRole: req.currentRole,
      conference: submission.conference?._id,
      submission: submission._id,
      targetLabel: submission.submissionId,
      description: `${publishImmediately ? 'Recorded and published' : 'Recorded draft'} decision "${outcome.replace(/_/g, ' ')}" for ${submission.submissionId} (Avg Score: ${avgScore ?? 'N/A'}).`,
    });

    if (publishImmediately && submission.primaryAuthor) {
      await createNotification({
        recipientId: submission.primaryAuthor,
        conferenceId: submission.conference?._id,
        submissionId: submission._id,
        title: `Final Decision Published: ${submission.submissionId}`,
        message: `Your paper "${submission.title}" received the decision: ${outcome.replace(/_/g, ' ').toUpperCase()}.`,
        type: 'decision',
      });
    }

    return res.json({
      success: true,
      message: publishImmediately
        ? `Decision (${outcome.replace(/_/g, ' ')}) published and author notified.`
        : `Decision (${outcome.replace(/_/g, ' ')}) saved as draft.`,
      data: submission,
    });
  } catch (err) {
    return next(err);
  }
};

const publishDecision = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.id).populate('conference', 'acronym');
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    if (!submission.decision || submission.decision.outcome === 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Please record a decision outcome before publishing.',
      });
    }

    if (submission.decision.isPublished) {
      return res.status(400).json({
        success: false,
        message: 'This decision has already been published to the author.',
      });
    }

    submission.decision.isPublished = true;
    submission.decision.decidedAt = submission.decision.decidedAt || new Date();
    submission.status = submission.decision.outcome;
    await submission.save();

    await recordAuditLog({
      activity: 'DECISION_PUBLISHED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Conference Chair',
      actorRole: req.currentRole,
      conference: submission.conference?._id,
      submission: submission._id,
      targetLabel: submission.submissionId,
      description: `Published decision "${submission.decision.outcome.replace(/_/g, ' ')}" for ${submission.submissionId}.`,
    });

    if (submission.primaryAuthor) {
      await createNotification({
        recipientId: submission.primaryAuthor,
        conferenceId: submission.conference?._id,
        submissionId: submission._id,
        title: `Final Decision Published: ${submission.submissionId}`,
        message: `The program committee decision for "${submission.title}" is now available: ${submission.decision.outcome.replace(/_/g, ' ').toUpperCase()}.`,
        type: 'decision',
      });
    }

    return res.json({
      success: true,
      message: `Decision published for ${submission.submissionId}.`,
      data: submission,
    });
  } catch (err) {
    return next(err);
  }
};

const bulkNotifyDecisions = async (req, res, next) => {
  try {
    const { submissionIds } = req.body;
    const query = Array.isArray(submissionIds) && submissionIds.length > 0
      ? { _id: { $in: submissionIds }, 'decision.outcome': { $ne: 'pending' } }
      : { 'decision.outcome': { $ne: 'pending' }, 'decision.isPublished': false };

    const targets = await Submission.find(query).populate('conference', 'acronym');
    let count = 0;

    for (const sub of targets) {
      sub.decision.isPublished = true;
      sub.status = sub.decision.outcome;
      await sub.save();

      if (sub.primaryAuthor) {
        await createNotification({
          recipientId: sub.primaryAuthor,
          conferenceId: sub.conference?._id,
          submissionId: sub._id,
          title: `Decision Notification: ${sub.submissionId}`,
          message: `Decision for "${sub.title}" (${sub.conference?.acronym}): ${sub.decision.outcome.replace(/_/g, ' ').toUpperCase()}.`,
          type: 'decision',
        });
      }
      count += 1;
    }

    await recordAuditLog({
      activity: 'BULK_DECISIONS_PUBLISHED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Conference Chair',
      actorRole: req.currentRole,
      targetLabel: `${count} submissions`,
      description: `Published decisions and dispatched bulk author notifications for ${count} paper(s).`,
    });

    return res.json({
      success: true,
      message: `Published and notified authors for ${count} submission(s).`,
      count,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDecisions,
  makeDecision,
  publishDecision,
  bulkNotifyDecisions,
};

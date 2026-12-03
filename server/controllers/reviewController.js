const Review = require('../models/Review');
const ReviewerAssignment = require('../models/ReviewerAssignment');
const Submission = require('../models/Submission');
const { calculateReviewScore, calculateAveragePaperScore } = require('../utils/calculateReviewScore');
const { recordAuditLog, createNotification } = require('../utils/auditLogger');

const getReviews = async (req, res, next) => {
  try {
    const { submissionId, reviewerId, conferenceId, status, mine } = req.query;
    const query = {};

    if (submissionId && submissionId !== 'all') query.submission = submissionId;
    if (conferenceId && conferenceId !== 'all') query.conference = conferenceId;
    if (status && status !== 'all') query.status = status;

    if (mine === 'true' && req.currentUser) {
      query.reviewer = req.currentUser._id;
    } else if (reviewerId && reviewerId !== 'all') {
      query.reviewer = reviewerId;
    }

    const reviews = await Review.find(query)
      .populate('submission', 'submissionId title track status decision')
      .populate('conference', 'title acronym')
      .populate('reviewer', 'name email affiliation')
      .sort({ updatedAt: -1 })
      .lean();

    const isAuthor = req.currentRole === 'author';
    const sanitized = isAuthor
      ? reviews
          .filter((r) => r.status === 'submitted')
          .map((r, idx) => ({
            ...r,
            reviewer: { _id: null, name: `Reviewer #${idx + 1}` },
            confidentialRemarksToChair: undefined,
          }))
      : reviews;

    return res.json({ success: true, data: sanitized });
  } catch (err) {
    return next(err);
  }
};

const getReviewById = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id)
      .populate('submission', 'submissionId title track abstract keywords manuscript')
      .populate('conference', 'title acronym deadlines')
      .populate('reviewer', 'name email affiliation')
      .lean();

    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    if (req.currentRole === 'author') {
      return res.json({
        success: true,
        data: {
          ...review,
          reviewer: { _id: null, name: 'Anonymous Reviewer' },
          confidentialRemarksToChair: undefined,
        },
      });
    }

    return res.json({ success: true, data: review });
  } catch (err) {
    return next(err);
  }
};

const saveOrUpdateReview = async (req, res, next) => {
  try {
    const {
      submissionId,
      assignmentId,
      scores,
      recommendation,
      strengths,
      weaknesses,
      detailedComments,
      suggestionsForImprovement,
      confidentialRemarksToChair,
    } = req.body;

    const reviewerId = req.currentUser?._id;
    const targetSubmissionId = submissionId || req.body.submission;

    let review = req.params.id
      ? await Review.findById(req.params.id)
      : await Review.findOne({ submission: targetSubmissionId, reviewer: reviewerId });

    if (review && review.status === 'submitted') {
      return res.status(400).json({
        success: false,
        message: 'This review has already been submitted and locked. Ask the Conference Chair to reopen it for edits.',
      });
    }

    const submission = await Submission.findById(
      review ? review.submission : targetSubmissionId
    ).populate('conference');

    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    const overallScore = calculateReviewScore(scores);

    if (review) {
      review.scores = scores;
      review.overallScore = overallScore;
      review.recommendation = recommendation;
      review.strengths = strengths;
      review.weaknesses = weaknesses;
      review.detailedComments = detailedComments;
      review.suggestionsForImprovement = suggestionsForImprovement || '';
      review.confidentialRemarksToChair = confidentialRemarksToChair || '';
      await review.save();
    } else {
      let assignment = assignmentId
        ? await ReviewerAssignment.findById(assignmentId)
        : await ReviewerAssignment.findOne({
            submission: submission._id,
            reviewer: reviewerId,
          });

      review = await Review.create({
        assignment: assignment?._id,
        submission: submission._id,
        conference: submission.conference._id,
        reviewer: reviewerId,
        scores,
        overallScore,
        recommendation,
        strengths,
        weaknesses,
        detailedComments,
        suggestionsForImprovement: suggestionsForImprovement || '',
        confidentialRemarksToChair: confidentialRemarksToChair || '',
        status: 'draft',
      });

      if (assignment) {
        assignment.invitationStatus = 'accepted';
        if (assignment.reviewStatus === 'pending') {
          assignment.reviewStatus = 'in_progress';
        }
        await assignment.save();
      }
    }

    return res.status(req.params.id ? 200 : 201).json({
      success: true,
      message: 'Review draft saved.',
      data: review,
    });
  } catch (err) {
    return next(err);
  }
};

const submitFinalReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id).populate({
      path: 'submission',
      populate: { path: 'conference', select: 'acronym chair' },
    });

    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    // Allow inline payload updates right before locking
    if (req.body && req.body.scores) {
      review.scores = req.body.scores;
      review.overallScore = calculateReviewScore(req.body.scores);
    } else {
      review.overallScore = calculateReviewScore(review.scores);
    }
    if (req.body?.recommendation) review.recommendation = req.body.recommendation;
    if (req.body?.strengths) review.strengths = req.body.strengths;
    if (req.body?.weaknesses) review.weaknesses = req.body.weaknesses;
    if (req.body?.detailedComments) review.detailedComments = req.body.detailedComments;
    if (req.body?.suggestionsForImprovement !== undefined) {
      review.suggestionsForImprovement = req.body.suggestionsForImprovement;
    }
    if (req.body?.confidentialRemarksToChair !== undefined) {
      review.confidentialRemarksToChair = req.body.confidentialRemarksToChair;
    }

    review.status = 'submitted';
    review.submittedAt = new Date();
    await review.save();

    await ReviewerAssignment.updateMany(
      { submission: review.submission._id, reviewer: review.reviewer },
      { $set: { invitationStatus: 'accepted', reviewStatus: 'completed' } }
    );

    // Recompute average review score on submission
    const allReviews = await Review.find({ submission: review.submission._id }).lean();
    const avgScore = calculateAveragePaperScore(allReviews);
    await Submission.findByIdAndUpdate(review.submission._id, {
      $set: { 'decision.averageScore': avgScore },
    });

    await recordAuditLog({
      activity: 'REVIEW_SUBMITTED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Reviewer',
      actorRole: req.currentRole,
      conference: review.conference,
      submission: review.submission._id,
      targetLabel: review.submission.submissionId,
      description: `Submitted and locked peer review for ${review.submission.submissionId} (Score: ${review.overallScore}/5, Recommendation: ${review.recommendation}).`,
    });

    if (review.submission?.conference?.chair) {
      await createNotification({
        recipientId: review.submission.conference.chair,
        conferenceId: review.conference,
        submissionId: review.submission._id,
        title: `Review Submitted: ${review.submission.submissionId}`,
        message: `A peer review (${review.overallScore}/5 — ${review.recommendation}) was submitted for "${review.submission.title}".`,
        type: 'review',
      });
    }

    return res.json({
      success: true,
      message: 'Final review submitted and locked.',
      data: review,
    });
  } catch (err) {
    return next(err);
  }
};

const reopenReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id).populate('submission', 'submissionId title');
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found.' });
    }

    review.status = 'reopened';
    await review.save();

    await ReviewerAssignment.updateMany(
      { submission: review.submission._id, reviewer: review.reviewer },
      { $set: { reviewStatus: 'in_progress' } }
    );

    await recordAuditLog({
      activity: 'REVIEW_REOPENED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Conference Chair',
      actorRole: req.currentRole,
      conference: review.conference,
      submission: review.submission._id,
      targetLabel: review.submission.submissionId,
      description: `Reopened review for ${review.submission.submissionId} so the reviewer can revise feedback.`,
    });

    await createNotification({
      recipientId: review.reviewer,
      conferenceId: review.conference,
      submissionId: review.submission._id,
      title: `Review Reopened: ${review.submission.submissionId}`,
      message: `The Conference Chair reopened your review for "${review.submission.title}" for revisions.`,
      type: 'review',
    });

    return res.json({
      success: true,
      message: 'Review reopened for revision.',
      data: review,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getReviews,
  getReviewById,
  saveOrUpdateReview,
  submitFinalReview,
  reopenReview,
};

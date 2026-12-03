const ReviewerAssignment = require('../models/ReviewerAssignment');
const Submission = require('../models/Submission');
const ConflictOfInterest = require('../models/ConflictOfInterest');
const User = require('../models/User');
const { recordAuditLog, createNotification } = require('../utils/auditLogger');

const getAssignments = async (req, res, next) => {
  try {
    const { conferenceId, submissionId, reviewerId, invitationStatus, reviewStatus, mine } = req.query;
    const query = {};

    if (conferenceId && conferenceId !== 'all') query.conference = conferenceId;
    if (submissionId && submissionId !== 'all') query.submission = submissionId;
    if (invitationStatus && invitationStatus !== 'all') query.invitationStatus = invitationStatus;
    if (reviewStatus && reviewStatus !== 'all') query.reviewStatus = reviewStatus;

    if (mine === 'true' && req.currentUser) {
      query.reviewer = req.currentUser._id;
    } else if (reviewerId && reviewerId !== 'all') {
      query.reviewer = reviewerId;
    }

    const assignments = await ReviewerAssignment.find(query)
      .populate({
        path: 'submission',
        select: 'submissionId title track category keywords status manuscript submittedAt decision',
      })
      .populate('conference', 'title acronym deadlines')
      .populate('reviewer', 'name email affiliation researchInterests')
      .populate('assignedBy', 'name email')
      .sort({ assignedAt: -1 })
      .lean();

    return res.json({ success: true, data: assignments });
  } catch (err) {
    return next(err);
  }
};

/**
 * Explainable keyword-based reviewer recommendation engine (FR-04.6).
 * Matches paper keywords and track against reviewer researchInterests,
 * flags active conflicts, and reports current reviewer workload.
 */
const getRecommendedReviewers = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.submissionId)
      .populate('conference', 'title acronym deadlines')
      .lean();

    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    const [reviewers, existingAssignments, activeConflicts, allAssignments] = await Promise.all([
      User.find({ role: { $in: ['reviewer', 'chair'] }, isActive: true })
        .select('name email affiliation department researchInterests role')
        .lean(),
      ReviewerAssignment.find({ submission: submission._id }).lean(),
      ConflictOfInterest.find({ submission: submission._id, status: 'active' }).lean(),
      ReviewerAssignment.find({ invitationStatus: { $ne: 'declined' } }).lean(),
    ]);

    const assignedSet = new Set(existingAssignments.map((a) => String(a.reviewer)));
    const conflictMap = new Map(activeConflicts.map((c) => [String(c.reviewer), c]));

    const workloadMap = new Map();
    for (const a of allAssignments) {
      const key = String(a.reviewer);
      workloadMap.set(key, (workloadMap.get(key) || 0) + 1);
    }

    const paperTerms = [
      ...(submission.keywords || []),
      submission.track || '',
      ...submission.title.split(/\s+/),
    ]
      .map((t) => t.toLowerCase().trim())
      .filter((t) => t.length > 2);

    const authorAffiliations = (submission.authors || []).map((a) =>
      a.affiliation.toLowerCase().trim()
    );
    const authorEmails = (submission.authors || []).map((a) => a.email.toLowerCase().trim());

    const recommendations = reviewers.map((rev) => {
      const revId = String(rev._id);
      const interests = rev.researchInterests || [];
      const matchedKeywords = [];

      for (const interest of interests) {
        const lowerInt = interest.toLowerCase();
        const isMatch = paperTerms.some(
          (term) => lowerInt.includes(term) || term.includes(lowerInt)
        );
        if (isMatch) {
          matchedKeywords.push(interest);
        }
      }

      const trackMatch = interests.some(
        (i) => i.toLowerCase() === (submission.track || '').toLowerCase()
      );

      const declaredConflict = conflictMap.get(revId) || null;
      const isAuthorMatch = authorEmails.includes((rev.email || '').toLowerCase());
      const sameAffiliation = authorAffiliations.some(
        (aff) => aff && rev.affiliation && aff === rev.affiliation.toLowerCase()
      );

      const workload = workloadMap.get(revId) || 0;
      const matchScore = matchedKeywords.length * 30 + (trackMatch ? 20 : 0) - workload * 3;

      let explanation = 'General program committee member';
      if (matchedKeywords.length > 0) {
        explanation = `Matched expertise: ${matchedKeywords.join(', ')}${
          trackMatch ? ` (Track match: ${submission.track})` : ''
        }`;
      } else if (trackMatch) {
        explanation = `Track alignment: ${submission.track}`;
      }

      return {
        reviewer: rev,
        alreadyAssigned: assignedSet.has(revId),
        hasConflict: Boolean(declaredConflict) || isAuthorMatch,
        potentialAffiliationConflict: !declaredConflict && sameAffiliation,
        conflictDetails: declaredConflict
          ? declaredConflict.reason
          : isAuthorMatch
          ? 'Reviewer is listed as a paper author'
          : null,
        workload,
        matchedKeywords,
        trackMatch,
        matchScore,
        explanation,
      };
    });

    recommendations.sort((a, b) => {
      if (a.hasConflict !== b.hasConflict) return a.hasConflict ? 1 : -1;
      return b.matchScore - a.matchScore;
    });

    return res.json({ success: true, data: recommendations });
  } catch (err) {
    return next(err);
  }
};

const assignReviewer = async (req, res, next) => {
  try {
    const { submissionId, reviewerId, deadline } = req.body;

    const [submission, reviewer] = await Promise.all([
      Submission.findById(submissionId).populate('conference'),
      User.findById(reviewerId),
    ]);

    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }
    if (!reviewer) {
      return res.status(404).json({ success: false, message: 'Reviewer not found.' });
    }

    // Strict Conflict of Interest Validation (FR-06.3)
    const activeConflict = await ConflictOfInterest.findOne({
      submission: submission._id,
      reviewer: reviewer._id,
      status: 'active',
    }).lean();

    if (activeConflict) {
      return res.status(409).json({
        success: false,
        code: 'CONFLICT_OF_INTEREST',
        message: `Cannot assign ${reviewer.name}: Active conflict of interest declared (${activeConflict.conflictType} — ${activeConflict.reason}).`,
      });
    }

    const isPaperAuthor = (submission.authors || []).some(
      (a) => a.email.toLowerCase() === reviewer.email.toLowerCase()
    );
    if (isPaperAuthor) {
      return res.status(409).json({
        success: false,
        code: 'CONFLICT_OF_INTEREST',
        message: `Cannot assign ${reviewer.name}: Reviewer is listed as an author on this paper.`,
      });
    }

    const assignment = await ReviewerAssignment.create({
      submission: submission._id,
      conference: submission.conference._id,
      reviewer: reviewer._id,
      assignedBy: req.currentUser?._id,
      invitationStatus: 'invited',
      reviewStatus: 'pending',
      deadline: deadline || submission.conference.deadlines?.review,
    });

    if (submission.status === 'submitted') {
      submission.status = 'under_review';
      await submission.save();
    }

    await recordAuditLog({
      activity: 'REVIEWER_ASSIGNED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Conference Chair',
      actorRole: req.currentRole,
      conference: submission.conference._id,
      submission: submission._id,
      targetLabel: submission.submissionId,
      description: `Assigned ${reviewer.name} to review ${submission.submissionId} ("${submission.title}").`,
    });

    await createNotification({
      recipientId: reviewer._id,
      conferenceId: submission.conference._id,
      submissionId: submission._id,
      title: `Review Invitation: ${submission.submissionId}`,
      message: `You have been invited to review "${submission.title}" for ${submission.conference.acronym}.`,
      type: 'assignment',
    });

    const populated = await ReviewerAssignment.findById(assignment._id)
      .populate('reviewer', 'name email affiliation researchInterests')
      .populate('submission', 'submissionId title track')
      .lean();

    return res.status(201).json({
      success: true,
      message: `${reviewer.name} assigned to ${submission.submissionId}.`,
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

const reassignReviewer = async (req, res, next) => {
  try {
    const { newReviewerId, deadline } = req.body;
    const assignment = await ReviewerAssignment.findById(req.params.id).populate('submission');
    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found.' });
    }

    const newReviewer = await User.findById(newReviewerId);
    if (!newReviewer) {
      return res.status(404).json({ success: false, message: 'Replacement reviewer not found.' });
    }

    const conflict = await ConflictOfInterest.findOne({
      submission: assignment.submission._id,
      reviewer: newReviewer._id,
      status: 'active',
    }).lean();

    if (conflict) {
      return res.status(409).json({
        success: false,
        code: 'CONFLICT_OF_INTEREST',
        message: `Cannot reassign to ${newReviewer.name}: Active conflict of interest (${conflict.reason}).`,
      });
    }

    assignment.reviewer = newReviewer._id;
    assignment.invitationStatus = 'invited';
    assignment.reviewStatus = 'pending';
    assignment.assignedAt = new Date();
    if (deadline) assignment.deadline = deadline;
    await assignment.save();

    await recordAuditLog({
      activity: 'REVIEWER_REASSIGNED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Conference Chair',
      actorRole: req.currentRole,
      conference: assignment.conference,
      submission: assignment.submission._id,
      targetLabel: assignment.submission.submissionId,
      description: `Reassigned ${assignment.submission.submissionId} to reviewer ${newReviewer.name}.`,
    });

    await createNotification({
      recipientId: newReviewer._id,
      conferenceId: assignment.conference,
      submissionId: assignment.submission._id,
      title: `Review Invitation: ${assignment.submission.submissionId}`,
      message: `You have been assigned to review "${assignment.submission.title}".`,
      type: 'assignment',
    });

    return res.json({
      success: true,
      message: `Reassigned paper to ${newReviewer.name}.`,
      data: assignment,
    });
  } catch (err) {
    return next(err);
  }
};

const removeAssignment = async (req, res, next) => {
  try {
    const assignment = await ReviewerAssignment.findByIdAndDelete(req.params.id)
      .populate('submission', 'submissionId title')
      .populate('reviewer', 'name');

    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found.' });
    }

    await recordAuditLog({
      activity: 'REVIEWER_REMOVED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Conference Chair',
      actorRole: req.currentRole,
      conference: assignment.conference,
      submission: assignment.submission?._id,
      targetLabel: assignment.submission?.submissionId || '',
      description: `Removed reviewer ${assignment.reviewer?.name || 'Reviewer'} from ${assignment.submission?.submissionId || 'paper'}.`,
    });

    return res.json({
      success: true,
      message: 'Reviewer assignment removed.',
    });
  } catch (err) {
    return next(err);
  }
};

const respondToAssignment = async (req, res, next) => {
  try {
    const { response, declineReason } = req.body;
    if (!['accepted', 'declined'].includes(response)) {
      return res.status(400).json({
        success: false,
        message: 'Response must be "accepted" or "declined".',
      });
    }

    const assignment = await ReviewerAssignment.findById(req.params.id)
      .populate('submission', 'submissionId title')
      .populate('conference', 'acronym chair');

    if (!assignment) {
      return res.status(404).json({ success: false, message: 'Assignment not found.' });
    }

    assignment.invitationStatus = response;
    assignment.respondedAt = new Date();
    if (response === 'declined') {
      assignment.declineReason = declineReason || 'Schedule conflict / outside area';
    } else if (assignment.reviewStatus === 'pending') {
      assignment.reviewStatus = 'in_progress';
    }
    await assignment.save();

    await recordAuditLog({
      activity: 'INVITATION_RESPONDED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Reviewer',
      actorRole: req.currentRole,
      conference: assignment.conference?._id,
      submission: assignment.submission?._id,
      targetLabel: assignment.submission?.submissionId || '',
      description: `Reviewer ${req.currentUser?.name || 'Reviewer'} ${response} the review invitation for ${assignment.submission?.submissionId}.`,
    });

    if (assignment.conference?.chair) {
      await createNotification({
        recipientId: assignment.conference.chair,
        conferenceId: assignment.conference._id,
        submissionId: assignment.submission?._id,
        title: `Invitation ${response}: ${assignment.submission?.submissionId}`,
        message: `${req.currentUser?.name || 'A reviewer'} ${response} the review invitation for "${assignment.submission?.title}".`,
        type: 'assignment',
      });
    }

    return res.json({
      success: true,
      message: `Review invitation ${response}.`,
      data: assignment,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getAssignments,
  getRecommendedReviewers,
  assignReviewer,
  reassignReviewer,
  removeAssignment,
  respondToAssignment,
};

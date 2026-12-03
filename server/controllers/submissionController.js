const Conference = require('../models/Conference');
const Submission = require('../models/Submission');
const ReviewerAssignment = require('../models/ReviewerAssignment');
const Review = require('../models/Review');
const Rebuttal = require('../models/Rebuttal');
const ConflictOfInterest = require('../models/ConflictOfInterest');
const User = require('../models/User');
const generateSubmissionId = require('../utils/generateSubmissionId');
const { recordAuditLog, createNotification } = require('../utils/auditLogger');

const parseJsonField = (value, fallback) => {
  if (typeof value !== 'string') return value ?? fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const getSubmissions = async (req, res, next) => {
  try {
    const { conferenceId, status, track, search, mine, reviewStatus } = req.query;
    const query = {};

    if (conferenceId && conferenceId !== 'all') {
      query.conference = conferenceId;
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    if (track && track !== 'all') {
      query.track = track;
    }

    if (mine === 'true' && req.currentUser) {
      query.$or = [
        { primaryAuthor: req.currentUser._id },
        { 'authors.email': req.currentUser.email },
      ];
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      const searchCond = [
        { submissionId: regex },
        { title: regex },
        { track: regex },
        { keywords: regex },
        { 'authors.name': regex },
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchCond }];
        delete query.$or;
      } else {
        query.$or = searchCond;
      }
    }

    const submissions = await Submission.find(query)
      .populate('conference', 'title acronym deadlines status venue')
      .populate('primaryAuthor', 'name email affiliation')
      .sort({ createdAt: -1 })
      .lean();

    const subIds = submissions.map((s) => s._id);

    const [assignments, reviews, conflicts] = await Promise.all([
      ReviewerAssignment.find({ submission: { $in: subIds } })
        .populate('reviewer', 'name email affiliation researchInterests')
        .lean(),
      Review.find({ submission: { $in: subIds } }).lean(),
      ConflictOfInterest.find({ submission: { $in: subIds }, status: 'active' }).lean(),
    ]);

    const assignMap = new Map();
    for (const a of assignments) {
      const key = String(a.submission);
      if (!assignMap.has(key)) assignMap.set(key, []);
      assignMap.get(key).push(a);
    }

    const reviewMap = new Map();
    for (const r of reviews) {
      const key = String(r.submission);
      if (!reviewMap.has(key)) reviewMap.set(key, []);
      reviewMap.get(key).push(r);
    }

    const conflictCountMap = new Map();
    for (const c of conflicts) {
      const key = String(c.submission);
      conflictCountMap.set(key, (conflictCountMap.get(key) || 0) + 1);
    }

    const isAuthorView = req.currentRole === 'author';

    let enriched = submissions.map((sub) => {
      const key = String(sub._id);
      const subAssigns = assignMap.get(key) || [];
      const subReviews = reviewMap.get(key) || [];
      const submittedReviews = subReviews.filter((r) => r.status === 'submitted');
      const activeAssigns = subAssigns.filter((a) => a.invitationStatus !== 'declined');
      const completedAssigns = activeAssigns.filter((a) => a.reviewStatus === 'completed');

      const computedReviewStatus =
        activeAssigns.length === 0
          ? 'unassigned'
          : completedAssigns.length === activeAssigns.length
          ? 'completed'
          : completedAssigns.length > 0
          ? 'in_progress'
          : 'pending';

      const avgScore =
        submittedReviews.length > 0
          ? Number(
              (
                submittedReviews.reduce((acc, r) => acc + (r.overallScore || 0), 0) /
                submittedReviews.length
              ).toFixed(2)
            )
          : sub.decision?.averageScore ?? null;

      return {
        ...sub,
        // Hide unpublished decision details from authors
        decision:
          isAuthorView && !sub.decision?.isPublished
            ? { outcome: 'pending', remarks: '', isPublished: false, averageScore: null }
            : sub.decision,
        assignments: isAuthorView
          ? []
          : subAssigns.map((a) => ({
              _id: a._id,
              reviewer: a.reviewer,
              invitationStatus: a.invitationStatus,
              reviewStatus: a.reviewStatus,
              assignedAt: a.assignedAt,
              deadline: a.deadline,
            })),
        reviewProgress: {
          assignedCount: activeAssigns.length,
          completedCount: completedAssigns.length,
          submittedReviewsCount: submittedReviews.length,
          averageScore: isAuthorView && !sub.decision?.isPublished ? null : avgScore,
          status: computedReviewStatus,
        },
        conflictCount: isAuthorView ? 0 : conflictCountMap.get(key) || 0,
      };
    });

    if (reviewStatus && reviewStatus !== 'all') {
      enriched = enriched.filter((s) => s.reviewProgress.status === reviewStatus);
    }

    return res.json({ success: true, data: enriched });
  } catch (err) {
    return next(err);
  }
};

const getSubmissionById = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate('conference')
      .populate('primaryAuthor', 'name email affiliation')
      .populate('decision.decidedBy', 'name email')
      .lean();

    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    const [assignments, reviews, rebuttals, conflicts] = await Promise.all([
      ReviewerAssignment.find({ submission: submission._id })
        .populate('reviewer', 'name email affiliation researchInterests')
        .lean(),
      Review.find({ submission: submission._id })
        .populate('reviewer', 'name email affiliation')
        .sort({ createdAt: 1 })
        .lean(),
      Rebuttal.find({ submission: submission._id })
        .populate('author', 'name email affiliation')
        .sort({ createdAt: -1 })
        .lean(),
      ConflictOfInterest.find({ submission: submission._id, status: 'active' })
        .populate('reviewer', 'name email affiliation')
        .lean(),
    ]);

    const role = req.currentRole;
    const userId = String(req.currentUser?._id || '');

    let visibleReviews = [];
    if (role === 'chair' || role === 'organizer' || role === 'admin') {
      visibleReviews = reviews;
    } else if (role === 'reviewer') {
      // Reviewer sees their own review + submitted peer reviews once they or chair view
      visibleReviews = reviews
        .filter((r) => String(r.reviewer?._id || r.reviewer) === userId || r.status === 'submitted')
        .map((r, idx) =>
          String(r.reviewer?._id || r.reviewer) === userId
            ? r
            : { ...r, reviewer: { _id: null, name: `Program Committee Reviewer #${idx + 1}` } }
        );
    } else if (role === 'author') {
      // Blind review: strip reviewer identities & confidential remarks, show only submitted reviews when rebuttal is open or decision is published
      const canSeeFeedback = submission.decision?.isPublished || submission.rebuttalAllowed;
      if (canSeeFeedback) {
        visibleReviews = reviews
          .filter((r) => r.status === 'submitted')
          .map((r, idx) => ({
            _id: r._id,
            anonymousLabel: `Reviewer #${idx + 1}`,
            scores: r.scores,
            overallScore: r.overallScore,
            recommendation: submission.decision?.isPublished ? r.recommendation : undefined,
            strengths: r.strengths,
            weaknesses: r.weaknesses,
            detailedComments: r.detailedComments,
            suggestionsForImprovement: r.suggestionsForImprovement,
            submittedAt: r.submittedAt,
          }));
      }
    }

    const sanitizedDecision =
      role === 'author' && !submission.decision?.isPublished
        ? { outcome: 'pending', remarks: '', isPublished: false, averageScore: null }
        : submission.decision;

    return res.json({
      success: true,
      data: {
        ...submission,
        decision: sanitizedDecision,
        assignments: role === 'author' ? [] : assignments,
        reviews: visibleReviews,
        rebuttals,
        conflicts: role === 'author' ? [] : conflicts,
      },
    });
  } catch (err) {
    return next(err);
  }
};

const createSubmission = async (req, res, next) => {
  try {
    const conferenceId = req.body.conference || req.body.conferenceId;
    const conference = await Conference.findById(conferenceId);
    if (!conference) {
      return res.status(404).json({ success: false, message: 'Selected conference was not found.' });
    }

    if (conference.status === 'closed' || conference.status === 'archived') {
      return res.status(400).json({
        success: false,
        message: 'This conference is closed and no longer accepts new submissions.',
      });
    }

    const authorsRaw = parseJsonField(req.body.authors, []);
    const keywordsRaw = parseJsonField(req.body.keywords, []);
    const keywords = Array.isArray(keywordsRaw)
      ? keywordsRaw.map((k) => String(k).trim()).filter(Boolean)
      : String(keywordsRaw || '')
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean);

    const authors =
      Array.isArray(authorsRaw) && authorsRaw.length > 0
        ? authorsRaw
        : [
            {
              name: req.currentUser?.name || 'Author',
              email: req.currentUser?.email || 'author@university.edu',
              affiliation: req.currentUser?.affiliation || 'University Department',
              isCorresponding: true,
            },
          ];

    const submissionId = await generateSubmissionId(conference.acronym);
    const saveAsDraft = req.body.saveAsDraft === true || req.body.saveAsDraft === 'true';
    const initialStatus = saveAsDraft ? 'draft' : 'submitted';

    const file = req.file;
    const manuscript = file
      ? {
          filename: file.filename,
          originalName: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          url: `/uploads/${file.filename}`,
          uploadedAt: new Date(),
        }
      : {
          filename: '',
          originalName: '',
          mimeType: 'application/pdf',
          size: 0,
          url: '',
        };

    const versions = file
      ? [
          {
            versionNumber: 1,
            filename: file.filename,
            originalName: file.originalname,
            size: file.size,
            url: `/uploads/${file.filename}`,
            notes: saveAsDraft ? 'Draft manuscript uploaded' : 'Initial paper submission',
            uploadedAt: new Date(),
            uploadedBy: req.currentUser?._id,
          },
        ]
      : [];

    const submission = await Submission.create({
      submissionId,
      conference: conference._id,
      primaryAuthor: req.currentUser?._id,
      authors,
      title: req.body.title,
      abstract: req.body.abstract,
      keywords,
      track: req.body.track,
      category: req.body.category || 'Full Paper',
      status: initialStatus,
      manuscript,
      versions,
      submittedAt: new Date(),
    });

    await recordAuditLog({
      activity: saveAsDraft ? 'PAPER_DRAFT_SAVED' : 'PAPER_SUBMITTED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Author',
      actorRole: req.currentRole,
      conference: conference._id,
      submission: submission._id,
      targetLabel: submission.submissionId,
      description: `${saveAsDraft ? 'Saved draft' : 'Submitted paper'} "${submission.title}" (${submission.submissionId}) to ${conference.acronym}.`,
    });

    if (!saveAsDraft) {
      if (conference.chair) {
        await createNotification({
          recipientId: conference.chair,
          conferenceId: conference._id,
          submissionId: submission._id,
          title: `New Submission: ${submission.submissionId}`,
          message: `Paper "${submission.title}" was submitted to ${conference.acronym} under track "${submission.track}".`,
          type: 'submission',
        });
      }
      if (req.currentUser?._id) {
        await createNotification({
          recipientId: req.currentUser._id,
          conferenceId: conference._id,
          submissionId: submission._id,
          title: `Submission Confirmed: ${submission.submissionId}`,
          message: `Your manuscript "${submission.title}" has been received for ${conference.acronym}.`,
          type: 'submission',
        });
      }
    }

    const populated = await Submission.findById(submission._id)
      .populate('conference', 'title acronym deadlines venue')
      .populate('primaryAuthor', 'name email affiliation')
      .lean();

    return res.status(201).json({
      success: true,
      message: saveAsDraft
        ? `Draft saved with ID ${submission.submissionId}.`
        : `Paper submitted successfully! Assigned ID: ${submission.submissionId}.`,
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
};

const updateSubmission = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.id).populate('conference');
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    if (submission.status === 'withdrawn') {
      return res.status(400).json({
        success: false,
        message: 'Withdrawn submissions cannot be edited.',
      });
    }

    // Check deadline for non-draft papers when edited by author (unless accepted_with_revision)
    if (
      req.currentRole === 'author' &&
      submission.status !== 'draft' &&
      submission.status !== 'accepted_with_revision' &&
      submission.conference?.deadlines?.submission &&
      new Date() > new Date(submission.conference.deadlines.submission)
    ) {
      return res.status(400).json({
        success: false,
        message: 'The submission deadline for this conference has passed. Paper edits are locked.',
      });
    }

    const { title, abstract, track, category, authors, keywords, status } = req.body;
    if (title !== undefined) submission.title = title;
    if (abstract !== undefined) submission.abstract = abstract;
    if (track !== undefined) submission.track = track;
    if (category !== undefined) submission.category = category;
    if (authors !== undefined) submission.authors = parseJsonField(authors, submission.authors);
    if (keywords !== undefined) {
      const parsedKw = parseJsonField(keywords, keywords);
      submission.keywords = Array.isArray(parsedKw)
        ? parsedKw
        : String(parsedKw)
            .split(',')
            .map((k) => k.trim())
            .filter(Boolean);
    }

    // Allow author to submit an existing draft
    if (status === 'submitted' && submission.status === 'draft') {
      submission.status = 'submitted';
      submission.submittedAt = new Date();
    }

    await submission.save();

    await recordAuditLog({
      activity: 'PAPER_UPDATED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Author',
      actorRole: req.currentRole,
      conference: submission.conference?._id,
      submission: submission._id,
      targetLabel: submission.submissionId,
      description: `Updated metadata or co-author details for ${submission.submissionId}.`,
    });

    return res.json({
      success: true,
      message: 'Submission updated successfully.',
      data: submission,
    });
  } catch (err) {
    return next(err);
  }
};

const uploadSubmissionManuscript = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.id).populate('conference');
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a valid PDF manuscript file.' });
    }

    if (submission.status === 'withdrawn') {
      return res.status(400).json({
        success: false,
        message: 'Cannot upload a manuscript for a withdrawn paper.',
      });
    }

    if (
      req.currentRole === 'author' &&
      submission.status !== 'draft' &&
      submission.status !== 'accepted_with_revision' &&
      submission.conference?.deadlines?.submission &&
      new Date() > new Date(submission.conference.deadlines.submission)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Submission deadline has passed. Manuscript replacement is closed.',
      });
    }

    const nextVersion = (submission.versions?.length || 0) + 1;
    const fileUrl = `/uploads/${req.file.filename}`;

    submission.manuscript = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      url: fileUrl,
      uploadedAt: new Date(),
    };

    submission.versions.push({
      versionNumber: nextVersion,
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
      url: fileUrl,
      notes: req.body.notes || `Uploaded manuscript revision v${nextVersion}`,
      uploadedAt: new Date(),
      uploadedBy: req.currentUser?._id,
    });

    await submission.save();

    await recordAuditLog({
      activity: 'MANUSCRIPT_UPLOADED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Author',
      actorRole: req.currentRole,
      conference: submission.conference?._id,
      submission: submission._id,
      targetLabel: submission.submissionId,
      description: `Uploaded manuscript v${nextVersion} (${req.file.originalname}) for ${submission.submissionId}.`,
    });

    return res.json({
      success: true,
      message: `Manuscript version ${nextVersion} uploaded successfully.`,
      data: submission,
    });
  } catch (err) {
    return next(err);
  }
};

const withdrawSubmission = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    if (submission.decision?.isPublished) {
      return res.status(400).json({
        success: false,
        message: 'A paper cannot be withdrawn after the final decision has been published.',
      });
    }

    submission.status = 'withdrawn';
    await submission.save();

    await recordAuditLog({
      activity: 'PAPER_WITHDRAWN',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Author',
      actorRole: req.currentRole,
      conference: submission.conference,
      submission: submission._id,
      targetLabel: submission.submissionId,
      description: `Author withdrew paper ${submission.submissionId} ("${submission.title}").`,
    });

    return res.json({
      success: true,
      message: `Submission ${submission.submissionId} has been withdrawn.`,
      data: submission,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getSubmissions,
  getSubmissionById,
  createSubmission,
  updateSubmission,
  uploadSubmissionManuscript,
  withdrawSubmission,
};

const User = require('../models/User');
const Conference = require('../models/Conference');
const Submission = require('../models/Submission');
const Review = require('../models/Review');
const ReviewerAssignment = require('../models/ReviewerAssignment');
const AuditLog = require('../models/AuditLog');
const exportToCsv = require('../utils/exportToCsv');
const { recordAuditLog } = require('../utils/auditLogger');

const getDemoProfiles = async (_req, res, next) => {
  try {
    const profiles = await User.find({ isDemoProfile: true })
      .select('name email affiliation department bio researchInterests role isActive')
      .sort({ role: 1 })
      .lean();

    return res.json({ success: true, data: profiles });
  } catch (err) {
    return next(err);
  }
};

const getUsers = async (req, res, next) => {
  try {
    const { search, role, status } = req.query;
    const query = {};
    if (role && role !== 'all') query.role = role;
    if (status === 'active') query.isActive = true;
    if (status === 'inactive') query.isActive = false;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: regex },
        { email: regex },
        { affiliation: regex },
        { researchInterests: regex },
      ];
    }

    const users = await User.find(query).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, data: users });
  } catch (err) {
    return next(err);
  }
};

const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const allowed = ['author', 'reviewer', 'chair', 'organizer', 'admin'];
    if (!allowed.includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid user role.' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { role } },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    await recordAuditLog({
      activity: 'USER_ROLE_UPDATED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Administrator',
      actorRole: req.currentRole,
      targetLabel: user.email,
      description: `Changed role of ${user.name} (${user.email}) to "${role}".`,
    });

    return res.json({
      success: true,
      message: `Updated ${user.name}'s role to ${role}.`,
      data: user,
    });
  } catch (err) {
    return next(err);
  }
};

const updateUserStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive: Boolean(isActive) } },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    await recordAuditLog({
      activity: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Administrator',
      actorRole: req.currentRole,
      targetLabel: user.email,
      description: `${isActive ? 'Activated' : 'Deactivated'} user account for ${user.name} (${user.email}).`,
    });

    return res.json({
      success: true,
      message: `Account ${isActive ? 'activated' : 'deactivated'} for ${user.name}.`,
      data: user,
    });
  } catch (err) {
    return next(err);
  }
};

const updateMyProfile = async (req, res, next) => {
  try {
    if (!req.currentUser) {
      return res.status(400).json({ success: false, message: 'No active user profile.' });
    }
    const { name, affiliation, department, bio, researchInterests } = req.body;
    const updates = {};
    if (name) updates.name = name;
    if (affiliation) updates.affiliation = affiliation;
    if (department !== undefined) updates.department = department;
    if (bio !== undefined) updates.bio = bio;
    if (researchInterests !== undefined) {
      updates.researchInterests = Array.isArray(researchInterests)
        ? researchInterests
        : String(researchInterests)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    const user = await User.findByIdAndUpdate(
      req.currentUser._id,
      { $set: updates },
      { new: true }
    );

    return res.json({
      success: true,
      message: 'Profile and research expertise updated.',
      data: user,
    });
  } catch (err) {
    return next(err);
  }
};

const getAuditLogs = async (req, res, next) => {
  try {
    const { activity, search, limit = 100 } = req.query;
    const query = {};
    if (activity && activity !== 'all') query.activity = activity;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { activity: regex },
        { actorName: regex },
        { targetLabel: regex },
        { description: regex },
      ];
    }

    const logs = await AuditLog.find(query)
      .populate('conference', 'acronym title')
      .populate('submission', 'submissionId title')
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();

    return res.json({ success: true, data: logs });
  } catch (err) {
    return next(err);
  }
};

const getReportsOverview = async (req, res, next) => {
  try {
    const { conferenceId } = req.query;
    const subQuery = conferenceId && conferenceId !== 'all' ? { conference: conferenceId } : {};
    const assignQuery = conferenceId && conferenceId !== 'all' ? { conference: conferenceId } : {};

    const [
      submissions,
      assignments,
      reviews,
      conferences,
      totalUsers,
      activeUsers,
    ] = await Promise.all([
      Submission.find(subQuery).populate('conference', 'acronym title deadlines').lean(),
      ReviewerAssignment.find(assignQuery).populate('reviewer', 'name email affiliation researchInterests').lean(),
      Review.find(conferenceId && conferenceId !== 'all' ? { conference: conferenceId } : {}).lean(),
      Conference.find().sort({ 'deadlines.submission': 1 }).lean(),
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
    ]);

    const statusCounts = {
      draft: 0,
      submitted: 0,
      under_review: 0,
      accepted: 0,
      accepted_with_revision: 0,
      rejected: 0,
      withdrawn: 0,
    };

    const trackMap = new Map();
    for (const s of submissions) {
      statusCounts[s.status] = (statusCounts[s.status] || 0) + 1;
      trackMap.set(s.track, (trackMap.get(s.track) || 0) + 1);
    }

    const activeAssignments = assignments.filter((a) => a.invitationStatus !== 'declined');
    const pendingReviews = activeAssignments.filter((a) => a.reviewStatus !== 'completed').length;
    const completedReviews = activeAssignments.filter((a) => a.reviewStatus === 'completed').length;
    const awaitingDecision = submissions.filter(
      (s) =>
        ['submitted', 'under_review'].includes(s.status) &&
        !s.decision?.isPublished
    ).length;

    // Reviewer workload aggregation
    const workloadMap = new Map();
    for (const a of activeAssignments) {
      if (!a.reviewer) continue;
      const key = String(a.reviewer._id);
      if (!workloadMap.has(key)) {
        workloadMap.set(key, {
          reviewerId: key,
          name: a.reviewer.name,
          email: a.reviewer.email,
          affiliation: a.reviewer.affiliation,
          assigned: 0,
          completed: 0,
          pending: 0,
        });
      }
      const entry = workloadMap.get(key);
      entry.assigned += 1;
      if (a.reviewStatus === 'completed') entry.completed += 1;
      else entry.pending += 1;
    }

    const statusDistribution = [
      { name: 'Submitted', key: 'submitted', count: statusCounts.submitted },
      { name: 'Under Review', key: 'under_review', count: statusCounts.under_review },
      { name: 'Accepted', key: 'accepted', count: statusCounts.accepted },
      { name: 'Revision', key: 'accepted_with_revision', count: statusCounts.accepted_with_revision },
      { name: 'Rejected', key: 'rejected', count: statusCounts.rejected },
      { name: 'Withdrawn', key: 'withdrawn', count: statusCounts.withdrawn },
    ];

    const trackDistribution = Array.from(trackMap.entries()).map(([track, count]) => ({
      track,
      count,
    }));

    return res.json({
      success: true,
      data: {
        summary: {
          totalConferences: conferences.length,
          openConferences: conferences.filter((c) => c.status === 'open').length,
          totalSubmissions: submissions.length,
          acceptedPapers: statusCounts.accepted + statusCounts.accepted_with_revision,
          strictAccepted: statusCounts.accepted,
          acceptedWithRevision: statusCounts.accepted_with_revision,
          rejectedPapers: statusCounts.rejected,
          underReview: statusCounts.under_review,
          pendingReviews,
          completedReviews,
          submittedReviewsCount: reviews.filter((r) => r.status === 'submitted').length,
          awaitingDecision,
          totalUsers,
          activeUsers,
        },
        statusDistribution,
        trackDistribution,
        reviewerWorkload: Array.from(workloadMap.values()),
        upcomingDeadlines: conferences
          .filter((c) => c.status !== 'archived')
          .map((c) => ({
            _id: c._id,
            acronym: c.acronym,
            title: c.title,
            status: c.status,
            submissionDeadline: c.deadlines?.submission,
            reviewDeadline: c.deadlines?.review,
            notificationDate: c.deadlines?.notification,
            cameraReadyDeadline: c.deadlines?.cameraReady,
          })),
      },
    });
  } catch (err) {
    return next(err);
  }
};

const exportConferenceCsv = async (req, res, next) => {
  try {
    const { conferenceId, status } = req.query;
    const query = {};
    if (conferenceId && conferenceId !== 'all') query.conference = conferenceId;
    if (status && status !== 'all') query.status = status;

    const submissions = await Submission.find(query)
      .populate('conference', 'acronym title')
      .sort({ submissionId: 1 })
      .lean();

    const subIds = submissions.map((s) => s._id);
    const reviews = await Review.find({ submission: { $in: subIds }, status: 'submitted' }).lean();
    const reviewMap = new Map();
    for (const r of reviews) {
      const k = String(r.submission);
      if (!reviewMap.has(k)) reviewMap.set(k, []);
      reviewMap.get(k).push(r);
    }

    const rows = submissions.map((s) => {
      const subReviews = reviewMap.get(String(s._id)) || [];
      const avg =
        subReviews.length > 0
          ? (
              subReviews.reduce((acc, r) => acc + (r.overallScore || 0), 0) /
              subReviews.length
            ).toFixed(2)
          : s.decision?.averageScore ?? '';

      return {
        submissionId: s.submissionId,
        conference: s.conference?.acronym || '',
        title: s.title,
        authors: (s.authors || []).map((a) => `${a.name} (${a.affiliation})`).join('; '),
        track: s.track,
        category: s.category,
        keywords: (s.keywords || []).join('; '),
        status: s.status,
        completedReviews: subReviews.length,
        averageScore: avg,
        decisionOutcome: s.decision?.outcome || 'pending',
        decisionPublished: s.decision?.isPublished ? 'Yes' : 'No',
        submittedAt: s.submittedAt ? new Date(s.submittedAt).toISOString().split('T')[0] : '',
      };
    });

    const columns = [
      { key: 'submissionId', label: 'Submission ID' },
      { key: 'conference', label: 'Conference' },
      { key: 'title', label: 'Paper Title' },
      { key: 'authors', label: 'Authors' },
      { key: 'track', label: 'Track' },
      { key: 'category', label: 'Category' },
      { key: 'keywords', label: 'Keywords' },
      { key: 'status', label: 'Paper Status' },
      { key: 'completedReviews', label: 'Completed Reviews' },
      { key: 'averageScore', label: 'Average Score' },
      { key: 'decisionOutcome', label: 'Decision Outcome' },
      { key: 'decisionPublished', label: 'Decision Published' },
      { key: 'submittedAt', label: 'Submitted Date' },
    ];

    const csv = exportToCsv(columns, rows);

    await recordAuditLog({
      activity: 'DATA_EXPORTED_CSV',
      actor: req.currentUser?._id,
      actorName: req.currentUser?.name || 'Authorized User',
      actorRole: req.currentRole,
      targetLabel: `${rows.length} rows`,
      description: `Exported conference paper report CSV (${rows.length} submission records).`,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cps-conference-report.csv"');
    return res.status(200).send(csv);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDemoProfiles,
  getUsers,
  updateUserRole,
  updateUserStatus,
  updateMyProfile,
  getAuditLogs,
  getReportsOverview,
  exportConferenceCsv,
};

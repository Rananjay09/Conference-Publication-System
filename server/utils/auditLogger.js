const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const User = require('../models/User');

/**
 * Persists an audit trail entry for key conference lifecycle actions.
 */
const recordAuditLog = async ({
  activity,
  actor,
  actorName,
  actorRole,
  conference,
  submission,
  targetLabel = '',
  description,
  metadata = {},
}) => {
  try {
    await AuditLog.create({
      activity,
      actor: actor || undefined,
      actorName: actorName || 'System',
      actorRole: actorRole || 'system',
      conference: conference || undefined,
      submission: submission || undefined,
      targetLabel,
      description,
      metadata,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record entry:', err.message);
  }
};

/**
 * Creates an in-app notification and records simulated email dispatch status (aligned with Level 0 DFD).
 */
const createNotification = async ({
  recipientId,
  conferenceId,
  submissionId,
  title,
  message,
  type = 'system',
}) => {
  try {
    const user = await User.findById(recipientId).select('email').lean();
    await Notification.create({
      recipient: recipientId,
      conference: conferenceId || undefined,
      submission: submissionId || undefined,
      title,
      message,
      type,
      isRead: false,
      emailDelivery: {
        sent: Boolean(user?.email),
        status: user?.email ? 'delivered' : 'skipped',
        recipientEmail: user?.email || '',
        loggedAt: new Date(),
      },
    });
  } catch (err) {
    console.error('[Notification] Failed to create notification:', err.message);
  }
};

module.exports = {
  recordAuditLog,
  createNotification,
};

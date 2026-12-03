const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    conference: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conference',
    },
    submission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['submission', 'assignment', 'review', 'decision', 'rebuttal', 'system'],
      default: 'system',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    emailDelivery: {
      sent: { type: Boolean, default: true },
      status: { type: String, enum: ['delivered', 'queued', 'skipped'], default: 'delivered' },
      recipientEmail: { type: String, default: '' },
      loggedAt: { type: Date, default: Date.now },
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);

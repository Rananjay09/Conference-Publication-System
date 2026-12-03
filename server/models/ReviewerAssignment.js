const mongoose = require('mongoose');

const reviewerAssignmentSchema = new mongoose.Schema(
  {
    submission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
    },
    conference: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conference',
      required: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    invitationStatus: {
      type: String,
      enum: ['invited', 'accepted', 'declined'],
      default: 'invited',
    },
    reviewStatus: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'pending',
    },
    assignedAt: {
      type: Date,
      default: Date.now,
    },
    deadline: {
      type: Date,
    },
    respondedAt: {
      type: Date,
    },
    declineReason: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

reviewerAssignmentSchema.index({ submission: 1, reviewer: 1 }, { unique: true });
reviewerAssignmentSchema.index({ reviewer: 1, invitationStatus: 1 });

module.exports = mongoose.model('ReviewerAssignment', reviewerAssignmentSchema);

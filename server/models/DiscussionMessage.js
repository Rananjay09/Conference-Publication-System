const mongoose = require('mongoose');

const discussionMessageSchema = new mongoose.Schema(
  {
    submission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    senderRole: {
      type: String,
      enum: ['reviewer', 'chair', 'organizer', 'admin'],
      required: true,
    },
    visibility: {
      type: String,
      enum: ['pc_confidential'],
      default: 'pc_confidential',
    },
    message: {
      type: String,
      required: [true, 'Discussion message cannot be empty'],
      trim: true,
    },
    isInitiatedByChair: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

discussionMessageSchema.index({ submission: 1, createdAt: 1 });

module.exports = mongoose.model('DiscussionMessage', discussionMessageSchema);

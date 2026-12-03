const mongoose = require('mongoose');

const conflictOfInterestSchema = new mongoose.Schema(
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
    declaredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    conflictType: {
      type: String,
      enum: ['coauthor', 'institutional', 'advisor', 'personal', 'other'],
      default: 'institutional',
    },
    reason: {
      type: String,
      required: [true, 'Conflict reason is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['active', 'resolved'],
      default: 'active',
    },
    declaredAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

conflictOfInterestSchema.index({ submission: 1, reviewer: 1 }, { unique: true });

module.exports = mongoose.model('ConflictOfInterest', conflictOfInterestSchema);

const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReviewerAssignment',
    },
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
    scores: {
      originality: { type: Number, min: 1, max: 5, required: true },
      technicalQuality: { type: Number, min: 1, max: 5, required: true },
      relevance: { type: Number, min: 1, max: 5, required: true },
      clarity: { type: Number, min: 1, max: 5, required: true },
      presentationQuality: { type: Number, min: 1, max: 5, required: true },
    },
    overallScore: {
      type: Number,
      min: 1,
      max: 5,
      default: 0,
    },
    recommendation: {
      type: String,
      enum: [
        'Strong Accept',
        'Accept',
        'Weak Accept',
        'Borderline',
        'Weak Reject',
        'Reject',
        'Strong Reject',
      ],
      required: true,
    },
    strengths: {
      type: String,
      required: [true, 'Strengths field is required'],
      trim: true,
    },
    weaknesses: {
      type: String,
      required: [true, 'Weaknesses field is required'],
      trim: true,
    },
    detailedComments: {
      type: String,
      required: [true, 'Detailed comments are required'],
      trim: true,
    },
    suggestionsForImprovement: {
      type: String,
      trim: true,
      default: '',
    },
    confidentialRemarksToChair: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'reopened'],
      default: 'draft',
    },
    submittedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

reviewSchema.index({ submission: 1, reviewer: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);

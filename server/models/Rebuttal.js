const mongoose = require('mongoose');

const rebuttalSchema = new mongoose.Schema(
  {
    submission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: [true, 'Rebuttal content is required'],
      trim: true,
    },
    addressedPoints: {
      type: String,
      trim: true,
      default: '',
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

rebuttalSchema.index({ submission: 1 });

module.exports = mongoose.model('Rebuttal', rebuttalSchema);

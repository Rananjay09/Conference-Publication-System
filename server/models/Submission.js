const mongoose = require('mongoose');

const authorInfoSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    affiliation: { type: String, required: true, trim: true },
    isCorresponding: { type: Boolean, default: false },
  },
  { _id: false }
);

const versionSchema = new mongoose.Schema(
  {
    versionNumber: { type: Number, required: true },
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    notes: { type: String, default: 'Initial submission' },
    uploadedAt: { type: Date, default: Date.now },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: true }
);

const submissionSchema = new mongoose.Schema(
  {
    submissionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    conference: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conference',
      required: [true, 'Conference is required'],
    },
    primaryAuthor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authors: {
      type: [authorInfoSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one author is required',
      },
    },
    title: {
      type: String,
      required: [true, 'Paper title is required'],
      trim: true,
      maxlength: 250,
    },
    abstract: {
      type: String,
      required: [true, 'Abstract is required'],
      trim: true,
    },
    keywords: {
      type: [String],
      default: [],
    },
    track: {
      type: String,
      required: [true, 'Research track is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Paper category is required'],
      default: 'Full Paper',
    },
    status: {
      type: String,
      enum: [
        'draft',
        'submitted',
        'under_review',
        'accepted',
        'accepted_with_revision',
        'rejected',
        'withdrawn',
      ],
      default: 'submitted',
    },
    manuscript: {
      filename: { type: String, default: '' },
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: 'application/pdf' },
      size: { type: Number, default: 0 },
      url: { type: String, default: '' },
      uploadedAt: { type: Date },
    },
    versions: {
      type: [versionSchema],
      default: [],
    },
    decision: {
      outcome: {
        type: String,
        enum: ['pending', 'accepted', 'rejected', 'accepted_with_revision'],
        default: 'pending',
      },
      remarks: { type: String, default: '' },
      averageScore: { type: Number, default: null },
      decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      decidedAt: { type: Date },
      isPublished: { type: Boolean, default: false },
    },
    rebuttalAllowed: {
      type: Boolean,
      default: true,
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

submissionSchema.index({ conference: 1, status: 1 });
submissionSchema.index({ primaryAuthor: 1 });

module.exports = mongoose.model('Submission', submissionSchema);

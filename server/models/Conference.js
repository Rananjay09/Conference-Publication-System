const mongoose = require('mongoose');

const trackSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const conferenceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Conference title is required'],
      trim: true,
      maxlength: 200,
    },
    acronym: {
      type: String,
      required: [true, 'Conference acronym is required'],
      trim: true,
      uppercase: true,
      maxlength: 30,
    },
    description: {
      type: String,
      required: [true, 'Conference description is required'],
      trim: true,
    },
    bannerImage: {
      type: String,
      default: '/assets/research-conference.jpg',
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    chair: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    institution: {
      type: String,
      required: [true, 'Organizing institution is required'],
      trim: true,
    },
    venue: {
      type: String,
      required: [true, 'Conference venue is required'],
      trim: true,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    status: {
      type: String,
      enum: ['draft', 'open', 'review', 'closed', 'archived'],
      default: 'open',
    },
    researchAreas: {
      type: [String],
      default: [],
    },
    tracks: {
      type: [trackSchema],
      default: [],
    },
    paperCategories: {
      type: [String],
      default: ['Full Paper', 'Short Paper', 'Poster'],
    },
    deadlines: {
      submission: { type: Date, required: true },
      review: { type: Date, required: true },
      notification: { type: Date, required: true },
      cameraReady: { type: Date, required: true },
    },
    callForPapers: {
      overview: { type: String, default: '' },
      guidelines: { type: String, default: '' },
      formattingRules: {
        type: String,
        default: 'IEEE two-column format, PDF only, maximum 15 MB, double-blind anonymous manuscript.',
      },
      topics: { type: [String], default: [] },
      isPublished: { type: Boolean, default: true },
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

conferenceSchema.index({ status: 1, startDate: 1 });
conferenceSchema.index({ acronym: 1 });

module.exports = mongoose.model('Conference', conferenceSchema);

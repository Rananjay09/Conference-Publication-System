const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      default: 'demo-prototype-hash',
      select: false,
    },
    affiliation: {
      type: String,
      required: [true, 'Affiliation is required'],
      trim: true,
      maxlength: 200,
    },
    department: {
      type: String,
      trim: true,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      default: '',
    },
    researchInterests: {
      type: [String],
      default: [],
    },
    role: {
      type: String,
      enum: ['author', 'reviewer', 'chair', 'organizer', 'admin'],
      default: 'author',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isDemoProfile: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ role: 1, isActive: 1 });

module.exports = mongoose.model('User', userSchema);

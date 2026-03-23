const mongoose = require('mongoose');

const workerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    bio: {
      type: String,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
      default: '',
    },
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
      },
    ],
    skills: [
      {
        type: String,
        trim: true,
      },
    ],
    // Service packages offered
    services: [
      {
        name: { type: String, required: true },
        description: { type: String, default: '' },
        category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
        price: { type: Number, required: true, min: 0 },
        priceType: {
          type: String,
          enum: ['fixed', 'hourly', 'starting_from'],
          default: 'fixed',
        },
        duration: { type: Number, default: 60 }, // in minutes
        isActive: { type: Boolean, default: true },
      },
    ],
    // Availability schedule
    availability: {
      monday: { start: String, end: String, isAvailable: { type: Boolean, default: true } },
      tuesday: { start: String, end: String, isAvailable: { type: Boolean, default: true } },
      wednesday: { start: String, end: String, isAvailable: { type: Boolean, default: true } },
      thursday: { start: String, end: String, isAvailable: { type: Boolean, default: true } },
      friday: { start: String, end: String, isAvailable: { type: Boolean, default: true } },
      saturday: { start: String, end: String, isAvailable: { type: Boolean, default: true } },
      sunday: { start: String, end: String, isAvailable: { type: Boolean, default: false } },
    },
    // Verification & Approval
    isVerified: {
      type: Boolean,
      default: false,
    },
    isApproved: {
      type: Boolean,
      default: false,
    },
    verificationDocuments: [
      {
        type: { type: String, enum: ['id', 'certificate', 'license', 'other'] },
        url: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    // Ratings
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    totalCompletedJobs: {
      type: Number,
      default: 0,
    },
    // Earnings
    totalEarnings: {
      type: Number,
      default: 0,
    },
    availableBalance: {
      type: Number,
      default: 0,
    },
    pendingBalance: {
      type: Number,
      default: 0,
    },
    // Stripe Connect
    stripeAccountId: {
      type: String,
      default: null,
    },
    stripeAccountVerified: {
      type: Boolean,
      default: false,
    },
    // Service radius in km
    serviceRadius: {
      type: Number,
      default: 25,
      min: 1,
      max: 100,
    },
    // Portfolio images
    portfolio: [
      {
        url: String,
        caption: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    // Featured / premium listing
    isFeatured: {
      type: Boolean,
      default: false,
    },
    featuredUntil: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

workerProfileSchema.index({ categories: 1 });
workerProfileSchema.index({ averageRating: -1 });
workerProfileSchema.index({ isApproved: 1, isVerified: 1 });

module.exports = mongoose.model('WorkerProfile', workerProfileSchema);

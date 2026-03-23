const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [500, 'Review cannot exceed 500 characters'],
    },
    // Sub-ratings
    qualityRating: { type: Number, min: 1, max: 5, default: null },
    punctualityRating: { type: Number, min: 1, max: 5, default: null },
    communicationRating: { type: Number, min: 1, max: 5, default: null },
    valueRating: { type: Number, min: 1, max: 5, default: null },
    // Worker reply
    reply: {
      text: { type: String, default: null },
      repliedAt: { type: Date, default: null },
    },
    isVisible: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// One review per booking
reviewSchema.index({ booking: 1 }, { unique: true });
reviewSchema.index({ worker: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);

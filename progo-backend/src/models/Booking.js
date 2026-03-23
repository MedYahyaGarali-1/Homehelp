const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    // Reference IDs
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
    workerProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'WorkerProfile',
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    // Service details
    service: {
      name: { type: String, required: true },
      description: { type: String, default: '' },
      price: { type: Number, required: true },
      priceType: {
        type: String,
        enum: ['fixed', 'hourly', 'starting_from'],
        default: 'fixed',
      },
    },
    // Booking type
    bookingType: {
      type: String,
      enum: ['instant', 'scheduled'],
      default: 'scheduled',
    },
    // Schedule
    scheduledDate: {
      type: Date,
      required: true,
    },
    scheduledTime: {
      type: String, // "14:00"
      required: true,
    },
    estimatedDuration: {
      type: Number, // in minutes
      default: 60,
    },
    // Location
    serviceLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
      },
      address: { type: String, required: true },
      city: { type: String, default: '' },
      additionalInfo: { type: String, default: '' },
    },
    // Status flow: pending -> accepted -> in_progress -> completed -> paid_out
    //              pending -> rejected
    //              pending/accepted -> cancelled
    status: {
      type: String,
      enum: [
        'pending',
        'accepted',
        'rejected',
        'in_progress',
        'completed',
        'cancelled',
        'disputed',
        'refunded',
        'paid_out',
      ],
      default: 'pending',
    },
    // Cancellation
    cancelledBy: {
      type: String,
      enum: ['customer', 'worker', 'admin', null],
      default: null,
    },
    cancellationReason: {
      type: String,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    // Pricing
    subtotal: {
      type: Number,
      required: true,
    },
    commissionRate: {
      type: Number,
      default: 0.20, // 20%
    },
    commissionAmount: {
      type: Number,
      default: 0,
    },
    workerPayout: {
      type: Number,
      default: 0,
    },
    // Payment
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'escrow', 'released', 'refunded', 'failed'],
      default: 'pending',
    },
    paymentIntentId: {
      type: String,
      default: null,
    },
    paymentMethod: {
      type: String,
      enum: ['card', 'mobile_wallet', 'flouci', 'd17', 'mobiflouss'],
      default: 'card',
    },
    // Timestamps for status changes
    acceptedAt: { type: Date, default: null },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    paidOutAt: { type: Date, default: null },
    // Customer notes
    customerNotes: {
      type: String,
      default: '',
      maxlength: 500,
    },
    // Worker notes (internal)
    workerNotes: {
      type: String,
      default: '',
      maxlength: 500,
    },
    // Dispute
    dispute: {
      reason: { type: String, default: null },
      description: { type: String, default: null },
      raisedBy: { type: String, enum: ['customer', 'worker', null], default: null },
      raisedAt: { type: Date, default: null },
      resolvedAt: { type: Date, default: null },
      resolution: { type: String, default: null },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
bookingSchema.index({ customer: 1, status: 1 });
bookingSchema.index({ worker: 1, status: 1 });
bookingSchema.index({ scheduledDate: 1 });
bookingSchema.index({ status: 1, paymentStatus: 1 });
bookingSchema.index({ 'serviceLocation.coordinates': '2dsphere' });

// Calculate commission and worker payout before saving
bookingSchema.pre('save', function (next) {
  if (this.isModified('subtotal') || this.isNew) {
    this.commissionAmount = Math.round(this.subtotal * this.commissionRate * 100) / 100;
    this.workerPayout = Math.round((this.subtotal - this.commissionAmount) * 100) / 100;
  }
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);

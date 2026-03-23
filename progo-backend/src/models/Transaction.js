const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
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
    type: {
      type: String,
      enum: ['payment', 'escrow_hold', 'escrow_release', 'commission', 'refund', 'withdrawal', 'payout'],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'TND', // Tunisian Dinar
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'cancelled'],
      default: 'pending',
    },
    // Payment gateway details
    stripePaymentIntentId: { type: String, default: null },
    stripeTransferId: { type: String, default: null },
    paymentMethod: {
      type: String,
      enum: ['card', 'mobile_wallet', 'flouci', 'd17', 'mobiflouss', 'bank_transfer'],
      default: 'card',
    },
    // Metadata
    description: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
  }
);

transactionSchema.index({ booking: 1 });
transactionSchema.index({ customer: 1, createdAt: -1 });
transactionSchema.index({ worker: 1, createdAt: -1 });
transactionSchema.index({ type: 1, status: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);

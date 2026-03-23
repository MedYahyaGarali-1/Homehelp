const Transaction = require('../models/Transaction');
const Booking = require('../models/Booking');
const WorkerProfile = require('../models/WorkerProfile');
const logger = require('../utils/logger');

/**
 * POST /api/payments/create-payment-intent
 * Create a Stripe payment intent for a booking
 */
const createPaymentIntent = async (req, res, next) => {
  try {
    const { bookingId } = req.body;

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: req.user._id,
      paymentStatus: 'pending',
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found or payment already processed.',
      });
    }

    // In production, create a real Stripe PaymentIntent:
    // const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    // const paymentIntent = await stripe.paymentIntents.create({
    //   amount: Math.round(booking.subtotal * 100), // Stripe uses cents
    //   currency: 'tnd',
    //   customer: req.user.stripeCustomerId,
    //   metadata: { bookingId: booking._id.toString() },
    //   capture_method: 'manual', // For escrow: authorize but don't capture
    // });

    // Simulated response
    const paymentIntent = {
      id: `pi_sim_${Date.now()}`,
      client_secret: `pi_sim_${Date.now()}_secret_${Math.random().toString(36)}`,
      amount: Math.round(booking.subtotal * 100),
      currency: 'tnd',
      status: 'requires_payment_method',
    };

    booking.paymentIntentId = paymentIntent.id;
    await booking.save();

    res.json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
        amount: booking.subtotal,
        bookingId: booking._id,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/confirm
 * Confirm payment (simulated - in production Stripe webhook handles this)
 */
const confirmPayment = async (req, res, next) => {
  try {
    const { bookingId, paymentIntentId } = req.body;

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found.',
      });
    }

    // Update payment status to escrow (money held)
    booking.paymentStatus = 'escrow';
    await booking.save();

    // Record the escrow transaction
    await Transaction.create({
      booking: booking._id,
      customer: booking.customer,
      worker: booking.worker,
      type: 'escrow_hold',
      amount: booking.subtotal,
      status: 'completed',
      stripePaymentIntentId: paymentIntentId || booking.paymentIntentId,
      description: `Payment held in escrow for ${booking.service.name}`,
    });

    res.json({
      success: true,
      message: 'Payment confirmed and held in escrow.',
      data: { booking },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/release/:bookingId
 * Release escrow payment to worker (called after job completion)
 * In production, this would be triggered automatically or by admin
 */
const releasePayment = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.bookingId,
      status: 'completed',
      paymentStatus: 'escrow',
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found or payment cannot be released.',
      });
    }

    // Only admin or system should release payments
    // For now, allow the completed status to trigger release

    // Update booking payment status
    booking.paymentStatus = 'released';
    booking.status = 'paid_out';
    booking.paidOutAt = new Date();
    await booking.save();

    // Update worker earnings
    const workerProfile = await WorkerProfile.findOne({ user: booking.worker });
    workerProfile.pendingBalance -= booking.workerPayout;
    workerProfile.availableBalance += booking.workerPayout;
    workerProfile.totalEarnings += booking.workerPayout;
    await workerProfile.save();

    // Record commission transaction
    await Transaction.create({
      booking: booking._id,
      customer: booking.customer,
      worker: booking.worker,
      type: 'commission',
      amount: booking.commissionAmount,
      status: 'completed',
      description: `Platform commission (${booking.commissionRate * 100}%) for ${booking.service.name}`,
    });

    // Record payout transaction
    await Transaction.create({
      booking: booking._id,
      customer: booking.customer,
      worker: booking.worker,
      type: 'payout',
      amount: booking.workerPayout,
      status: 'completed',
      description: `Payout to worker for ${booking.service.name}`,
    });

    // Notify worker
    const { sendNotification } = require('../config/socket');
    const Notification = require('../models/Notification');

    await Notification.create({
      recipient: booking.worker,
      type: 'payment_released',
      title: 'Payment Received!',
      body: `${booking.workerPayout} TND has been added to your balance for ${booking.service.name}.`,
      data: { bookingId: booking._id, amount: booking.workerPayout },
    });

    sendNotification(booking.worker.toString(), {
      type: 'payment_released',
      bookingId: booking._id,
      amount: booking.workerPayout,
    });

    res.json({
      success: true,
      data: {
        booking,
        payout: booking.workerPayout,
        commission: booking.commissionAmount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/payments/transactions
 * Get user's transaction history
 */
const getTransactions = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, type } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {
      $or: [{ customer: req.user._id }, { worker: req.user._id }],
    };
    if (type) {
      filter.type = type;
    }

    const total = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .populate('booking', 'service scheduledDate status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/webhook
 * Stripe webhook handler
 */
const stripeWebhook = async (req, res, next) => {
  try {
    // In production:
    // const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    // const sig = req.headers['stripe-signature'];
    // const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);

    const event = req.body;

    switch (event.type) {
      case 'payment_intent.succeeded':
        logger.info('Payment succeeded:', event.data?.object?.id);
        // Handle successful payment
        break;
      case 'payment_intent.payment_failed':
        logger.info('Payment failed:', event.data?.object?.id);
        // Handle failed payment
        break;
      default:
        logger.info(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPaymentIntent,
  confirmPayment,
  releasePayment,
  getTransactions,
  stripeWebhook,
};

const WorkerProfile = require('../models/WorkerProfile');
const Booking = require('../models/Booking');
const logger = require('../utils/logger');

/**
 * GET /api/workers/profile
 * Get my worker profile
 */
const getMyProfile = async (req, res, next) => {
  try {
    const profile = await WorkerProfile.findOne({ user: req.user._id })
      .populate('categories', 'name slug icon');

    if (!profile) {
      return res.status(404).json({
        success: false,
        error: 'Worker profile not found.',
      });
    }

    res.json({
      success: true,
      data: { profile },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/workers/profile
 * Update worker profile
 */
const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      'bio', 'skills', 'categories', 'availability',
      'serviceRadius', 'portfolio',
    ];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const profile = await WorkerProfile.findOneAndUpdate(
      { user: req.user._id },
      updates,
      { new: true, runValidators: true }
    ).populate('categories', 'name slug icon');

    if (!profile) {
      return res.status(404).json({
        success: false,
        error: 'Worker profile not found.',
      });
    }

    res.json({
      success: true,
      data: { profile },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/workers/services
 * Add a service offering
 */
const addService = async (req, res, next) => {
  try {
    const { name, description, price, priceType, duration, categoryId } = req.body;

    const profile = await WorkerProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({
        success: false,
        error: 'Worker profile not found.',
      });
    }

    profile.services.push({
      name,
      description,
      price,
      priceType: priceType || 'fixed',
      duration: duration || 60,
      category: categoryId,
    });

    // Add category if not already in list
    if (categoryId && !profile.categories.includes(categoryId)) {
      profile.categories.push(categoryId);
    }

    await profile.save();

    res.status(201).json({
      success: true,
      data: { profile },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/workers/services/:serviceIndex
 * Update a service
 */
const updateService = async (req, res, next) => {
  try {
    const { serviceIndex } = req.params;
    const profile = await WorkerProfile.findOne({ user: req.user._id });

    if (!profile || !profile.services[serviceIndex]) {
      return res.status(404).json({
        success: false,
        error: 'Service not found.',
      });
    }

    const allowedFields = ['name', 'description', 'price', 'priceType', 'duration', 'isActive'];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        profile.services[serviceIndex][field] = req.body[field];
      }
    });

    await profile.save();

    res.json({
      success: true,
      data: { profile },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/workers/services/:serviceIndex
 * Remove a service
 */
const removeService = async (req, res, next) => {
  try {
    const { serviceIndex } = req.params;
    const profile = await WorkerProfile.findOne({ user: req.user._id });

    if (!profile || !profile.services[serviceIndex]) {
      return res.status(404).json({
        success: false,
        error: 'Service not found.',
      });
    }

    profile.services.splice(serviceIndex, 1);
    await profile.save();

    res.json({
      success: true,
      data: { profile },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/workers/bookings
 * Get worker's bookings
 */
const getMyBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = { worker: req.user._id };
    if (status) {
      filter.status = status;
    }

    const total = await Booking.countDocuments(filter);
    const bookings = await Booking.find(filter)
      .populate('customer', 'firstName lastName avatar phone')
      .populate('category', 'name icon')
      .sort({ scheduledDate: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: {
        bookings,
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
 * PUT /api/workers/bookings/:bookingId/accept
 * Accept a booking
 */
const acceptBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.bookingId,
      worker: req.user._id,
      status: 'pending',
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found or cannot be accepted.',
      });
    }

    booking.status = 'accepted';
    booking.acceptedAt = new Date();
    await booking.save();

    // Send notification to customer
    const { sendNotification } = require('../config/socket');
    const Notification = require('../models/Notification');

    await Notification.create({
      recipient: booking.customer,
      type: 'booking_accepted',
      title: 'Booking Accepted!',
      body: `Your booking for ${booking.service.name} has been accepted.`,
      data: { bookingId: booking._id },
    });

    sendNotification(booking.customer.toString(), {
      type: 'booking_accepted',
      bookingId: booking._id,
    });

    res.json({
      success: true,
      data: { booking },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/workers/bookings/:bookingId/reject
 * Reject a booking
 */
const rejectBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.bookingId,
      worker: req.user._id,
      status: 'pending',
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found or cannot be rejected.',
      });
    }

    booking.status = 'rejected';
    booking.workerNotes = req.body.reason || '';
    await booking.save();

    // Send notification to customer
    const { sendNotification } = require('../config/socket');
    const Notification = require('../models/Notification');

    await Notification.create({
      recipient: booking.customer,
      type: 'booking_rejected',
      title: 'Booking Declined',
      body: `Your booking for ${booking.service.name} was declined. Please try another worker.`,
      data: { bookingId: booking._id },
    });

    sendNotification(booking.customer.toString(), {
      type: 'booking_rejected',
      bookingId: booking._id,
    });

    // TODO: Initiate refund if payment was held

    res.json({
      success: true,
      data: { booking },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/workers/bookings/:bookingId/start
 * Mark a job as started
 */
const startJob = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.bookingId,
      worker: req.user._id,
      status: 'accepted',
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found or cannot be started.',
      });
    }

    booking.status = 'in_progress';
    booking.startedAt = new Date();
    await booking.save();

    res.json({
      success: true,
      data: { booking },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/workers/bookings/:bookingId/complete
 * Mark a job as completed
 */
const completeJob = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.bookingId,
      worker: req.user._id,
      status: 'in_progress',
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found or cannot be completed.',
      });
    }

    booking.status = 'completed';
    booking.completedAt = new Date();
    await booking.save();

    // Update worker's pending balance
    const profile = await WorkerProfile.findOne({ user: req.user._id });
    profile.pendingBalance += booking.workerPayout;
    profile.totalCompletedJobs += 1;
    await profile.save();

    // Create transaction for escrow release
    const Transaction = require('../models/Transaction');
    await Transaction.create({
      booking: booking._id,
      customer: booking.customer,
      worker: booking.worker,
      type: 'escrow_release',
      amount: booking.workerPayout,
      status: 'pending',
      description: `Payment for ${booking.service.name} (minus ${booking.commissionRate * 100}% commission)`,
    });

    // Notify customer
    const { sendNotification } = require('../config/socket');
    const NotificationModel = require('../models/Notification');

    await NotificationModel.create({
      recipient: booking.customer,
      type: 'booking_completed',
      title: 'Job Completed!',
      body: `${booking.service.name} has been marked as completed. Please leave a review!`,
      data: { bookingId: booking._id },
    });

    sendNotification(booking.customer.toString(), {
      type: 'booking_completed',
      bookingId: booking._id,
    });

    res.json({
      success: true,
      data: { booking },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/workers/earnings
 * Get earnings summary
 */
const getEarnings = async (req, res, next) => {
  try {
    const profile = await WorkerProfile.findOne({ user: req.user._id });

    if (!profile) {
      return res.status(404).json({
        success: false,
        error: 'Worker profile not found.',
      });
    }

    const Transaction = require('../models/Transaction');
    const recentTransactions = await Transaction.find({
      worker: req.user._id,
      type: { $in: ['escrow_release', 'payout', 'withdrawal'] },
    })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      data: {
        totalEarnings: profile.totalEarnings,
        availableBalance: profile.availableBalance,
        pendingBalance: profile.pendingBalance,
        totalCompletedJobs: profile.totalCompletedJobs,
        recentTransactions,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/workers/withdraw
 * Request a withdrawal
 */
const requestWithdrawal = async (req, res, next) => {
  try {
    const { amount } = req.body;
    const profile = await WorkerProfile.findOne({ user: req.user._id });

    if (!profile) {
      return res.status(404).json({
        success: false,
        error: 'Worker profile not found.',
      });
    }

    if (amount > profile.availableBalance) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient available balance.',
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Withdrawal amount must be greater than 0.',
      });
    }

    // Deduct from available balance
    profile.availableBalance -= amount;
    await profile.save();

    // Create withdrawal transaction
    const Transaction = require('../models/Transaction');
    const transaction = await Transaction.create({
      booking: null, // No specific booking
      customer: req.user._id,
      worker: req.user._id,
      type: 'withdrawal',
      amount,
      status: 'pending',
      description: `Withdrawal request for ${amount} TND`,
    });

    // TODO: Process actual payout via Stripe Connect or bank transfer

    res.json({
      success: true,
      data: {
        transaction,
        newBalance: profile.availableBalance,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyProfile,
  updateProfile,
  addService,
  updateService,
  removeService,
  getMyBookings,
  acceptBooking,
  rejectBooking,
  startJob,
  completeJob,
  getEarnings,
  requestWithdrawal,
};

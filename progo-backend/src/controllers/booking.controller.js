const Booking = require('../models/Booking');
const WorkerProfile = require('../models/WorkerProfile');
const Transaction = require('../models/Transaction');
const Notification = require('../models/Notification');
const { sendNotification } = require('../config/socket');
const logger = require('../utils/logger');

/**
 * POST /api/bookings
 * Create a new booking (customer)
 */
const createBooking = async (req, res, next) => {
  try {
    const {
      workerId,
      serviceIndex,
      scheduledDate,
      scheduledTime,
      bookingType,
      address,
      city,
      additionalInfo,
      customerNotes,
      coordinates,
      paymentMethodId,
    } = req.body;

    // Get worker profile
    const workerProfile = await WorkerProfile.findOne({ user: workerId });
    if (!workerProfile) {
      return res.status(404).json({
        success: false,
        error: 'Worker not found.',
      });
    }

    if (!workerProfile.isApproved) {
      return res.status(400).json({
        success: false,
        error: 'This worker is not yet approved for bookings.',
      });
    }

    // Get the selected service
    const service = workerProfile.services[serviceIndex];
    if (!service || !service.isActive) {
      return res.status(400).json({
        success: false,
        error: 'Selected service is not available.',
      });
    }

    // Validate scheduled date is in the future
    const bookingDate = new Date(scheduledDate);
    if (bookingDate < new Date()) {
      return res.status(400).json({
        success: false,
        error: 'Booking date must be in the future.',
      });
    }

    // Calculate commission
    const commissionRate = parseFloat(process.env.PLATFORM_COMMISSION_RATE) || 0.20;
    const subtotal = service.price;
    const commissionAmount = Math.round(subtotal * commissionRate * 100) / 100;
    const workerPayout = Math.round((subtotal - commissionAmount) * 100) / 100;

    // Create booking
    const booking = await Booking.create({
      customer: req.user._id,
      worker: workerId,
      workerProfile: workerProfile._id,
      category: service.category,
      service: {
        name: service.name,
        description: service.description,
        price: service.price,
        priceType: service.priceType,
      },
      bookingType: bookingType || 'scheduled',
      scheduledDate: bookingDate,
      scheduledTime,
      estimatedDuration: service.duration,
      serviceLocation: {
        type: 'Point',
        coordinates: coordinates || [0, 0],
        address,
        city: city || '',
        additionalInfo: additionalInfo || '',
      },
      subtotal,
      commissionRate,
      commissionAmount,
      workerPayout,
      customerNotes: customerNotes || '',
      paymentStatus: 'pending',
    });

    // Create payment intent (Stripe escrow)
    // In production, create a Stripe PaymentIntent here
    // For now, we'll simulate the payment
    booking.paymentStatus = 'escrow';
    booking.paymentIntentId = `pi_simulated_${booking._id}`;
    await booking.save();

    // Create escrow transaction
    await Transaction.create({
      booking: booking._id,
      customer: req.user._id,
      worker: workerId,
      type: 'escrow_hold',
      amount: subtotal,
      status: 'completed',
      description: `Escrow hold for ${service.name}`,
      stripePaymentIntentId: booking.paymentIntentId,
    });

    // Notify worker of new booking
    await Notification.create({
      recipient: workerId,
      type: 'booking_new',
      title: 'New Booking Request!',
      body: `You have a new booking request for ${service.name} on ${bookingDate.toLocaleDateString()}.`,
      data: { bookingId: booking._id },
    });

    sendNotification(workerId.toString(), {
      type: 'booking_new',
      bookingId: booking._id,
      serviceName: service.name,
    });

    // Populate and return
    const populatedBooking = await Booking.findById(booking._id)
      .populate('worker', 'firstName lastName avatar phone')
      .populate('category', 'name icon');

    res.status(201).json({
      success: true,
      data: { booking: populatedBooking },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/bookings/:bookingId
 * Get a single booking
 */
const getBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.bookingId)
      .populate('customer', 'firstName lastName avatar phone email')
      .populate('worker', 'firstName lastName avatar phone email')
      .populate('category', 'name icon');

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found.',
      });
    }

    // Only booking participants or admin can view
    const isParticipant =
      booking.customer._id.equals(req.user._id) ||
      booking.worker._id.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isParticipant && !isAdmin) {
      return res.status(403).json({
        success: false,
        error: 'Access denied.',
      });
    }

    res.json({
      success: true,
      data: { booking },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/bookings/:bookingId/cancel
 * Cancel a booking (customer or worker)
 */
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found.',
      });
    }

    // Check if user is participant
    const isCustomer = booking.customer.equals(req.user._id);
    const isWorker = booking.worker.equals(req.user._id);

    if (!isCustomer && !isWorker && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Access denied.',
      });
    }

    // Can only cancel pending or accepted bookings
    if (!['pending', 'accepted'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        error: `Cannot cancel a booking with status: ${booking.status}`,
      });
    }

    booking.status = 'cancelled';
    booking.cancelledBy = isCustomer ? 'customer' : isWorker ? 'worker' : 'admin';
    booking.cancellationReason = req.body.reason || '';
    booking.cancelledAt = new Date();

    // Refund if payment was in escrow
    if (booking.paymentStatus === 'escrow') {
      booking.paymentStatus = 'refunded';

      // Create refund transaction
      await Transaction.create({
        booking: booking._id,
        customer: booking.customer,
        worker: booking.worker,
        type: 'refund',
        amount: booking.subtotal,
        status: 'completed',
        description: `Refund for cancelled booking - ${booking.service.name}`,
      });
    }

    await booking.save();

    // Notify the other party
    const recipientId = isCustomer ? booking.worker : booking.customer;
    await Notification.create({
      recipient: recipientId,
      type: 'booking_cancelled',
      title: 'Booking Cancelled',
      body: `A booking for ${booking.service.name} has been cancelled.`,
      data: { bookingId: booking._id },
    });

    sendNotification(recipientId.toString(), {
      type: 'booking_cancelled',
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
 * POST /api/bookings/:bookingId/dispute
 * Raise a dispute on a booking
 */
const raiseDispute = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found.',
      });
    }

    const isCustomer = booking.customer.equals(req.user._id);
    const isWorker = booking.worker.equals(req.user._id);

    if (!isCustomer && !isWorker) {
      return res.status(403).json({
        success: false,
        error: 'Access denied.',
      });
    }

    if (!['completed', 'in_progress'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        error: 'Disputes can only be raised on active or completed bookings.',
      });
    }

    booking.status = 'disputed';
    booking.dispute = {
      reason: req.body.reason,
      description: req.body.description,
      raisedBy: isCustomer ? 'customer' : 'worker',
      raisedAt: new Date(),
    };
    await booking.save();

    res.json({
      success: true,
      data: { booking },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBooking,
  getBooking,
  cancelBooking,
  raiseDispute,
};

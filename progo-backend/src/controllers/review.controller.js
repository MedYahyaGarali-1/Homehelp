const Review = require('../models/Review');
const Booking = require('../models/Booking');
const WorkerProfile = require('../models/WorkerProfile');
const Notification = require('../models/Notification');
const { sendNotification } = require('../config/socket');
const logger = require('../utils/logger');

/**
 * POST /api/reviews
 * Create a review for a completed booking
 */
const createReview = async (req, res, next) => {
  try {
    const {
      bookingId,
      rating,
      comment,
      qualityRating,
      punctualityRating,
      communicationRating,
      valueRating,
    } = req.body;

    // Check booking exists and is completed
    const booking = await Booking.findOne({
      _id: bookingId,
      customer: req.user._id,
      status: { $in: ['completed', 'paid_out'] },
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Booking not found or not eligible for review.',
      });
    }

    // Check if already reviewed
    const existingReview = await Review.findOne({ booking: bookingId });
    if (existingReview) {
      return res.status(400).json({
        success: false,
        error: 'You have already reviewed this booking.',
      });
    }

    // Create review
    const review = await Review.create({
      booking: bookingId,
      customer: req.user._id,
      worker: booking.worker,
      rating,
      comment,
      qualityRating,
      punctualityRating,
      communicationRating,
      valueRating,
    });

    // Update worker's average rating
    const allReviews = await Review.find({ worker: booking.worker, isVisible: true });
    const avgRating =
      allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

    await WorkerProfile.findOneAndUpdate(
      { user: booking.worker },
      {
        averageRating: Math.round(avgRating * 10) / 10,
        totalReviews: allReviews.length,
      }
    );

    // Notify worker
    await Notification.create({
      recipient: booking.worker,
      type: 'review_received',
      title: 'New Review!',
      body: `You received a ${rating}-star review for ${booking.service.name}.`,
      data: { reviewId: review._id, bookingId },
    });

    sendNotification(booking.worker.toString(), {
      type: 'review_received',
      rating,
    });

    res.status(201).json({
      success: true,
      data: { review },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/reviews/worker/:workerId
 * Get reviews for a specific worker
 */
const getWorkerReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = { worker: req.params.workerId, isVisible: true };

    const total = await Review.countDocuments(filter);
    const reviews = await Review.find(filter)
      .populate('customer', 'firstName lastName avatar')
      .populate('booking', 'service scheduledDate')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: {
        reviews,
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
 * POST /api/reviews/:reviewId/reply
 * Worker replies to a review
 */
const replyToReview = async (req, res, next) => {
  try {
    const review = await Review.findOne({
      _id: req.params.reviewId,
      worker: req.user._id,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        error: 'Review not found.',
      });
    }

    if (review.reply && review.reply.text) {
      return res.status(400).json({
        success: false,
        error: 'You have already replied to this review.',
      });
    }

    review.reply = {
      text: req.body.text,
      repliedAt: new Date(),
    };
    await review.save();

    res.json({
      success: true,
      data: { review },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReview,
  getWorkerReviews,
  replyToReview,
};

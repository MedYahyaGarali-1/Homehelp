const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const Review = require('../models/Review');
const Category = require('../models/Category');
const Notification = require('../models/Notification');
const { sendNotification } = require('../config/socket');
const logger = require('../utils/logger');

// ==================== DASHBOARD ====================

/**
 * GET /api/admin/dashboard
 * Get admin dashboard statistics
 */
const getDashboard = async (req, res, next) => {
  try {
    const [
      totalCustomers,
      totalWorkers,
      totalBookings,
      activeBookings,
      completedBookings,
      totalRevenue,
      pendingApprovals,
      disputedBookings,
    ] = await Promise.all([
      User.countDocuments({ role: 'customer', isActive: true }),
      User.countDocuments({ role: 'worker', isActive: true }),
      Booking.countDocuments(),
      Booking.countDocuments({ status: { $in: ['pending', 'accepted', 'in_progress'] } }),
      Booking.countDocuments({ status: { $in: ['completed', 'paid_out'] } }),
      Transaction.aggregate([
        { $match: { type: 'commission', status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      WorkerProfile.countDocuments({ isApproved: false }),
      Booking.countDocuments({ status: 'disputed' }),
    ]);

    // Revenue for last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentRevenue = await Transaction.aggregate([
      {
        $match: {
          type: 'commission',
          status: 'completed',
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    // Top workers by completed jobs
    const topWorkers = await WorkerProfile.find({ isApproved: true })
      .populate('user', 'firstName lastName avatar')
      .sort({ totalCompletedJobs: -1 })
      .limit(5)
      .select('user averageRating totalReviews totalCompletedJobs totalEarnings');

    // Bookings by category
    const bookingsByCategory = await Booking.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    // Populate category names
    const populatedCategories = await Category.populate(bookingsByCategory, {
      path: '_id',
      select: 'name icon',
    });

    res.json({
      success: true,
      data: {
        stats: {
          totalCustomers,
          totalWorkers,
          totalBookings,
          activeBookings,
          completedBookings,
          totalRevenue: totalRevenue[0]?.total || 0,
          recentRevenue: recentRevenue[0]?.total || 0,
          pendingApprovals,
          disputedBookings,
        },
        topWorkers,
        bookingsByCategory: populatedCategories,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ==================== WORKER MANAGEMENT ====================

/**
 * GET /api/admin/workers
 * List all workers with filters
 */
const getWorkers = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20, q } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    let userFilter = { role: 'worker' };
    if (q) {
      userFilter.$or = [
        { firstName: { $regex: q, $options: 'i' } },
        { lastName: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ];
    }

    const users = await User.find(userFilter).select('_id');
    const userIds = users.map((u) => u._id);

    let profileFilter = { user: { $in: userIds } };
    if (status === 'pending') profileFilter.isApproved = false;
    if (status === 'approved') profileFilter.isApproved = true;
    if (status === 'verified') profileFilter.isVerified = true;

    const total = await WorkerProfile.countDocuments(profileFilter);
    const workers = await WorkerProfile.find(profileFilter)
      .populate('user', 'firstName lastName email phone avatar isActive createdAt')
      .populate('categories', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: {
        workers,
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
 * PUT /api/admin/workers/:workerId/approve
 * Approve a worker
 */
const approveWorker = async (req, res, next) => {
  try {
    const profile = await WorkerProfile.findOneAndUpdate(
      { user: req.params.workerId },
      { isApproved: true, isVerified: true },
      { new: true }
    ).populate('user', 'firstName lastName email');

    if (!profile) {
      return res.status(404).json({
        success: false,
        error: 'Worker not found.',
      });
    }

    // Notify worker
    await Notification.create({
      recipient: req.params.workerId,
      type: 'worker_approved',
      title: 'Profile Approved! 🎉',
      body: 'Your profile has been verified and approved. You can now start receiving bookings!',
      data: {},
    });

    sendNotification(req.params.workerId, {
      type: 'worker_approved',
    });

    res.json({
      success: true,
      data: { profile },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/admin/workers/:workerId/suspend
 * Suspend a worker
 */
const suspendWorker = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.params.workerId, { isActive: false });
    const profile = await WorkerProfile.findOneAndUpdate(
      { user: req.params.workerId },
      { isApproved: false },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Worker suspended.',
      data: { profile },
    });
  } catch (error) {
    next(error);
  }
};

// ==================== TRANSACTIONS ====================

/**
 * GET /api/admin/transactions
 * List all transactions
 */
const getTransactions = async (req, res, next) => {
  try {
    const { type, status, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (type) filter.type = type;
    if (status) filter.status = status;

    const total = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .populate('customer', 'firstName lastName email')
      .populate('worker', 'firstName lastName email')
      .populate('booking', 'service status scheduledDate')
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

// ==================== BOOKINGS ====================

/**
 * GET /api/admin/bookings
 * List all bookings with filters
 */
const getBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (status) filter.status = status;

    const total = await Booking.countDocuments(filter);
    const bookings = await Booking.find(filter)
      .populate('customer', 'firstName lastName email phone')
      .populate('worker', 'firstName lastName email phone')
      .populate('category', 'name icon')
      .sort({ createdAt: -1 })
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

// ==================== DISPUTES ====================

/**
 * PUT /api/admin/bookings/:bookingId/resolve-dispute
 * Resolve a disputed booking
 */
const resolveDispute = async (req, res, next) => {
  try {
    const { resolution, refund } = req.body;

    const booking = await Booking.findOne({
      _id: req.params.bookingId,
      status: 'disputed',
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: 'Disputed booking not found.',
      });
    }

    booking.dispute.resolvedAt = new Date();
    booking.dispute.resolution = resolution;

    if (refund) {
      booking.status = 'refunded';
      booking.paymentStatus = 'refunded';

      // Create refund transaction
      await Transaction.create({
        booking: booking._id,
        customer: booking.customer,
        worker: booking.worker,
        type: 'refund',
        amount: booking.subtotal,
        status: 'completed',
        description: `Refund after dispute resolution for ${booking.service.name}`,
      });
    } else {
      booking.status = 'completed';
    }

    await booking.save();

    res.json({
      success: true,
      data: { booking },
    });
  } catch (error) {
    next(error);
  }
};

// ==================== CATEGORIES ====================

/**
 * POST /api/admin/categories
 * Create a new category
 */
const createCategory = async (req, res, next) => {
  try {
    const { name, description, icon, image, parentCategory, sortOrder } = req.body;

    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    const category = await Category.create({
      name,
      slug,
      description,
      icon,
      image,
      parentCategory,
      sortOrder: sortOrder || 0,
    });

    res.status(201).json({
      success: true,
      data: { category },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/admin/categories/:categoryId
 * Update a category
 */
const updateCategory = async (req, res, next) => {
  try {
    const updates = {};
    ['name', 'description', 'icon', 'image', 'isActive', 'sortOrder'].forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (updates.name) {
      updates.slug = updates.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    }

    const category = await Category.findByIdAndUpdate(
      req.params.categoryId,
      updates,
      { new: true, runValidators: true }
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        error: 'Category not found.',
      });
    }

    res.json({
      success: true,
      data: { category },
    });
  } catch (error) {
    next(error);
  }
};

// ==================== USERS ====================

/**
 * GET /api/admin/users
 * List all users
 */
const getUsers = async (req, res, next) => {
  try {
    const { role, page = 1, limit = 20, q } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (role) filter.role = role;
    if (q) {
      filter.$or = [
        { firstName: { $regex: q, $options: 'i' } },
        { lastName: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ];
    }

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: {
        users,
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

module.exports = {
  getDashboard,
  getWorkers,
  approveWorker,
  suspendWorker,
  getTransactions,
  getBookings,
  resolveDispute,
  createCategory,
  updateCategory,
  getUsers,
};

const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const Category = require('../models/Category');
const logger = require('../utils/logger');

/**
 * GET /api/customers/search-workers
 * Search workers by category, location, rating, price
 */
const searchWorkers = async (req, res, next) => {
  try {
    const {
      category,
      lat,
      lng,
      radius = 25, // km
      minPrice,
      maxPrice,
      minRating,
      sortBy = 'rating', // rating, price, distance
      page = 1,
      limit = 20,
      q, // search query
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build worker profile filter
    const profileFilter = {
      isApproved: true,
      isVerified: true,
    };

    if (category) {
      profileFilter.categories = category;
    }

    if (minRating) {
      profileFilter.averageRating = { $gte: parseFloat(minRating) };
    }

    // Price filter on services
    if (minPrice || maxPrice) {
      profileFilter['services.isActive'] = true;
      if (minPrice) {
        profileFilter['services.price'] = { ...profileFilter['services.price'], $gte: parseFloat(minPrice) };
      }
      if (maxPrice) {
        profileFilter['services.price'] = { ...profileFilter['services.price'], $lte: parseFloat(maxPrice) };
      }
    }

    // Build user filter for location query
    let userFilter = { role: 'worker', isActive: true };
    let userIds = null;

    // If location provided, find nearby workers first
    if (lat && lng) {
      const nearbyUsers = await User.find({
        ...userFilter,
        'location.coordinates': {
          $nearSphere: {
            $geometry: {
              type: 'Point',
              coordinates: [parseFloat(lng), parseFloat(lat)],
            },
            $maxDistance: parseInt(radius) * 1000, // Convert km to meters
          },
        },
      }).select('_id');

      userIds = nearbyUsers.map((u) => u._id);
      profileFilter.user = { $in: userIds };
    }

    // Text search
    if (q) {
      const searchUsers = await User.find({
        role: 'worker',
        isActive: true,
        $or: [
          { firstName: { $regex: q, $options: 'i' } },
          { lastName: { $regex: q, $options: 'i' } },
        ],
      }).select('_id');

      const searchIds = searchUsers.map((u) => u._id);

      if (profileFilter.user) {
        // Intersect with location results
        profileFilter.user = {
          $in: userIds.filter((id) => searchIds.some((sid) => sid.equals(id))),
        };
      } else {
        profileFilter.user = { $in: searchIds };
      }

      // Also search by skills
      profileFilter.$or = [
        { user: profileFilter.user },
        { skills: { $regex: q, $options: 'i' } },
        { 'services.name': { $regex: q, $options: 'i' } },
      ];
      delete profileFilter.user;
    }

    // Sort
    let sort = {};
    switch (sortBy) {
      case 'price':
        sort = { 'services.0.price': 1 };
        break;
      case 'reviews':
        sort = { totalReviews: -1 };
        break;
      case 'rating':
      default:
        sort = { averageRating: -1, totalReviews: -1 };
        break;
    }

    const total = await WorkerProfile.countDocuments(profileFilter);
    const workers = await WorkerProfile.find(profileFilter)
      .populate('user', 'firstName lastName avatar location phone')
      .populate('categories', 'name slug icon')
      .sort(sort)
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
 * GET /api/customers/worker/:workerId
 * Get a single worker's full profile
 */
const getWorkerProfile = async (req, res, next) => {
  try {
    const workerProfile = await WorkerProfile.findOne({ user: req.params.workerId })
      .populate('user', 'firstName lastName avatar location phone email')
      .populate('categories', 'name slug icon');

    if (!workerProfile) {
      return res.status(404).json({
        success: false,
        error: 'Worker not found.',
      });
    }

    res.json({
      success: true,
      data: { worker: workerProfile },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/customers/orders
 * Get customer's booking history
 */
const getMyOrders = async (req, res, next) => {
  try {
    const Booking = require('../models/Booking');
    const { status, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = { customer: req.user._id };
    if (status) {
      filter.status = status;
    }

    const total = await Booking.countDocuments(filter);
    const bookings = await Booking.find(filter)
      .populate('worker', 'firstName lastName avatar phone')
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

module.exports = {
  searchWorkers,
  getWorkerProfile,
  getMyOrders,
};

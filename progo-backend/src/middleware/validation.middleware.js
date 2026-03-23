const { body, param, query, validationResult } = require('express-validator');

/**
 * Process validation results
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

// ==================== AUTH VALIDATORS ====================

const registerValidation = [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('phone').notEmpty().withMessage('Phone number is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('firstName').notEmpty().trim().withMessage('First name is required'),
  body('lastName').notEmpty().trim().withMessage('Last name is required'),
  body('role')
    .isIn(['customer', 'worker'])
    .withMessage('Role must be customer or worker'),
  validate,
];

const loginValidation = [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
];

// ==================== BOOKING VALIDATORS ====================

const createBookingValidation = [
  body('workerId').isMongoId().withMessage('Valid worker ID is required'),
  body('serviceIndex')
    .isInt({ min: 0 })
    .withMessage('Valid service index is required'),
  body('scheduledDate').isISO8601().withMessage('Valid scheduled date is required'),
  body('scheduledTime')
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Valid time format (HH:MM) is required'),
  body('address').notEmpty().withMessage('Service address is required'),
  body('paymentMethodId').notEmpty().withMessage('Payment method is required'),
  validate,
];

// ==================== REVIEW VALIDATORS ====================

const createReviewValidation = [
  body('bookingId').isMongoId().withMessage('Valid booking ID is required'),
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('comment')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Comment cannot exceed 500 characters'),
  validate,
];

// ==================== WORKER PROFILE VALIDATORS ====================

const updateProfileValidation = [
  body('bio')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Bio cannot exceed 500 characters'),
  body('serviceRadius')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Service radius must be between 1 and 100 km'),
  validate,
];

const addServiceValidation = [
  body('name').notEmpty().withMessage('Service name is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('priceType')
    .optional()
    .isIn(['fixed', 'hourly', 'starting_from'])
    .withMessage('Invalid price type'),
  body('categoryId').isMongoId().withMessage('Valid category ID is required'),
  validate,
];

// ==================== SEARCH VALIDATORS ====================

const searchValidation = [
  query('lat').optional().isFloat().withMessage('Latitude must be a number'),
  query('lng').optional().isFloat().withMessage('Longitude must be a number'),
  query('radius').optional().isInt({ min: 1 }).withMessage('Radius must be positive'),
  query('category').optional().isMongoId().withMessage('Valid category ID required'),
  query('minPrice').optional().isFloat({ min: 0 }).withMessage('Min price must be positive'),
  query('maxPrice').optional().isFloat({ min: 0 }).withMessage('Max price must be positive'),
  query('minRating').optional().isFloat({ min: 0, max: 5 }).withMessage('Rating must be 0-5'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be positive'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be 1-50'),
  validate,
];

module.exports = {
  validate,
  registerValidation,
  loginValidation,
  createBookingValidation,
  createReviewValidation,
  updateProfileValidation,
  addServiceValidation,
  searchValidation,
};

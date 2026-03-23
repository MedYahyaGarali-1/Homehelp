const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { searchValidation } = require('../middleware/validation.middleware');
const {
  searchWorkers,
  getWorkerProfile,
  getMyOrders,
} = require('../controllers/customer.controller');

// All routes require authentication
router.use(authenticate);

// Search workers
router.get('/search-workers', searchValidation, searchWorkers);

// Get specific worker profile
router.get('/worker/:workerId', getWorkerProfile);

// Get my orders (customer)
router.get('/orders', authorize('customer'), getMyOrders);

module.exports = router;

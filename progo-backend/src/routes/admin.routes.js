const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth.middleware');
const {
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
} = require('../controllers/admin.controller');

// All admin routes require authentication and admin role
router.use(authenticate, authorize('admin'));

// Dashboard
router.get('/dashboard', getDashboard);

// Worker management
router.get('/workers', getWorkers);
router.put('/workers/:workerId/approve', approveWorker);
router.put('/workers/:workerId/suspend', suspendWorker);

// Transactions
router.get('/transactions', getTransactions);

// Bookings
router.get('/bookings', getBookings);
router.put('/bookings/:bookingId/resolve-dispute', resolveDispute);

// Categories
router.post('/categories', createCategory);
router.put('/categories/:categoryId', updateCategory);

// Users
router.get('/users', getUsers);

module.exports = router;

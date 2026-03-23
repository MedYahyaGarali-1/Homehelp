const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth.middleware');
const {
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
} = require('../controllers/worker.controller');

// All routes require authentication and worker role
router.use(authenticate, authorize('worker'));

// Profile management
router.get('/profile', getMyProfile);
router.put('/profile', updateProfile);

// Service management
router.post('/services', addService);
router.put('/services/:serviceIndex', updateService);
router.delete('/services/:serviceIndex', removeService);

// Booking management
router.get('/bookings', getMyBookings);
router.put('/bookings/:bookingId/accept', acceptBooking);
router.put('/bookings/:bookingId/reject', rejectBooking);
router.put('/bookings/:bookingId/start', startJob);
router.put('/bookings/:bookingId/complete', completeJob);

// Earnings
router.get('/earnings', getEarnings);
router.post('/withdraw', requestWithdrawal);

module.exports = router;

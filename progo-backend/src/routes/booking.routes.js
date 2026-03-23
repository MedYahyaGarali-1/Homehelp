const router = require('express').Router();
const { authenticate } = require('../middleware/auth.middleware');
const { createBookingValidation } = require('../middleware/validation.middleware');
const {
  createBooking,
  getBooking,
  cancelBooking,
  raiseDispute,
} = require('../controllers/booking.controller');

router.use(authenticate);

router.post('/', createBookingValidation, createBooking);
router.get('/:bookingId', getBooking);
router.put('/:bookingId/cancel', cancelBooking);
router.post('/:bookingId/dispute', raiseDispute);

module.exports = router;

const router = require('express').Router();
const { authenticate } = require('../middleware/auth.middleware');
const {
  createPaymentIntent,
  confirmPayment,
  releasePayment,
  getTransactions,
  stripeWebhook,
} = require('../controllers/payment.controller');

// Stripe webhook (no auth, uses Stripe signature verification)
router.post('/webhook', stripeWebhook);

// Protected routes
router.use(authenticate);

router.post('/create-payment-intent', createPaymentIntent);
router.post('/confirm', confirmPayment);
router.post('/release/:bookingId', releasePayment);
router.get('/transactions', getTransactions);

module.exports = router;

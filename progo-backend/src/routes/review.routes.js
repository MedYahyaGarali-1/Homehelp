const router = require('express').Router();
const { authenticate } = require('../middleware/auth.middleware');
const { createReviewValidation } = require('../middleware/validation.middleware');
const {
  createReview,
  getWorkerReviews,
  replyToReview,
} = require('../controllers/review.controller');

router.use(authenticate);

router.post('/', createReviewValidation, createReview);
router.get('/worker/:workerId', getWorkerReviews);
router.post('/:reviewId/reply', replyToReview);

module.exports = router;

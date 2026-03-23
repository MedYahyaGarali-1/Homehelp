const router = require('express').Router();
const { getCategories, getCategoryBySlug } = require('../controllers/category.controller');

// Public routes
router.get('/', getCategories);
router.get('/:slug', getCategoryBySlug);

module.exports = router;

const express = require('express');
const router = express.Router();
const upload = require('../config/multer'); // Import multer config
const {
  getAllPosts,
  getPost,
  getCreatePost,
  createPost,
  getEditPost,
  updatePost,
  deletePost
} = require('../controllers/postController');

// Middleware to check if user is authenticated
const ensureAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  req.flash('error_msg', 'Please log in to view this resource');
  res.redirect('/auth/login');
};

// IMPORTANT: Specific routes must come BEFORE dynamic routes
// Protected routes (specific routes first)
router.get('/new', ensureAuthenticated, getCreatePost);
router.post('/', ensureAuthenticated, upload.single('featuredImage'), createPost); // Image upload

// Public routes
router.get('/', getAllPosts);

// More specific routes before dynamic ID routes
router.get('/:id/edit', ensureAuthenticated, getEditPost);
router.put('/:id', ensureAuthenticated, upload.single('featuredImage'), updatePost); // Image upload
router.delete('/:id', ensureAuthenticated, deletePost);

// Dynamic routes last
router.get('/:id', getPost);

module.exports = router;

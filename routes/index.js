const express = require('express');
const router = express.Router();
const { getAllPosts } = require('../controllers/postController');

// Home page
router.get('/', getAllPosts);

module.exports = router;

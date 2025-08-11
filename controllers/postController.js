const Post = require('../models/Post');
const fs = require('fs');
const path = require('path');

// Get all posts
exports.getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find({ status: 'published' })
      .populate('author', 'name avatar')
      .sort({ createdAt: -1 });
    
    console.log(`Found ${posts.length} posts`);
    
    res.render('index', { 
      title: 'Blog Posts', 
      posts,
      user: req.user
    });
  } catch (err) {
    console.error('Get all posts error:', err);
    req.flash('error_msg', 'Error loading posts');
    res.redirect('/');
  }
};

// Show single post
exports.getPost = async (req, res) => {
  try {
    console.log('Getting post with ID:', req.params.id);
    
    const post = await Post.findById(req.params.id)
      .populate('author', 'name avatar email');
    
    if (!post) {
      console.log('Post not found with ID:', req.params.id);
      req.flash('error_msg', 'Post not found');
      return res.redirect('/posts');
    }

    console.log('Post found:', post.title);
    res.render('post_show', { 
      title: post.title, 
      post 
    });
  } catch (err) {
    console.error('Get post error:', err);
    req.flash('error_msg', 'Error loading post: ' + err.message);
    res.redirect('/posts');
  }
};

// Show create post form
exports.getCreatePost = (req, res) => {
  console.log('Showing create post form for user:', req.user.name);
  res.render('post_edit', { 
    title: 'Create New Post',
    post: null,
    action: '/posts'
  });
};

// Create new post with image
exports.createPost = async (req, res) => {
  try {
    console.log('Creating post with data:', req.body);
    console.log('Uploaded file:', req.file);
    
    const { title, content, tags, status } = req.body;
    
    // Validation
    if (!title || !content) {
      // Delete uploaded file if validation fails
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      req.flash('error_msg', 'Title and content are required');
      return res.redirect('/posts/new');
    }
    
    const newPost = new Post({
      title: title.trim(),
      content: content.trim(),
      author: req.user.id,
      tags: tags ? tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0) : [],
      status: status || 'published',
      featuredImage: req.file ? `/uploads/${req.file.filename}` : null
    });

    const savedPost = await newPost.save();
    console.log('Post saved successfully:', savedPost._id);
    
    req.flash('success_msg', 'Post created successfully');
    res.redirect('/posts');
  } catch (err) {
    console.error('Create post error:', err);
    
    // Delete uploaded file on error
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    
    req.flash('error_msg', 'Error creating post: ' + err.message);
    res.redirect('/posts/new');
  }
};

// Show edit post form
exports.getEditPost = async (req, res) => {
  try {
    console.log('Getting post for edit with ID:', req.params.id);
    
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      req.flash('error_msg', 'Post not found');
      return res.redirect('/posts');
    }

    // Check if user owns the post
    if (post.author.toString() !== req.user.id) {
      req.flash('error_msg', 'Not authorized to edit this post');
      return res.redirect('/posts');
    }

    res.render('post_edit', { 
      title: 'Edit Post',
      post,
      action: `/posts/${post._id}?_method=PUT`
    });
  } catch (err) {
    console.error('Get edit post error:', err);
    req.flash('error_msg', 'Error loading post for editing');
    res.redirect('/posts');
  }
};

// Update post with image
exports.updatePost = async (req, res) => {
  try {
    console.log('Updating post with ID:', req.params.id);
    console.log('Updated file:', req.file);
    
    const { title, content, tags, status } = req.body;
    
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      req.flash('error_msg', 'Post not found');
      return res.redirect('/posts');
    }

    // Check if user owns the post
    if (post.author.toString() !== req.user.id) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      req.flash('error_msg', 'Not authorized to update this post');
      return res.redirect('/posts');
    }

    // Validation
    if (!title || !content) {
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      req.flash('error_msg', 'Title and content are required');
      return res.redirect(`/posts/${req.params.id}/edit`);
    }

    // Delete old image if new one is uploaded
    if (req.file && post.featuredImage) {
      const oldImagePath = path.join('public', post.featuredImage);
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    post.title = title.trim();
    post.content = content.trim();
    post.tags = tags ? tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0) : [];
    post.status = status || 'published';
    
    // Update image if new one is uploaded
    if (req.file) {
      post.featuredImage = `/uploads/${req.file.filename}`;
    }

    await post.save();
    console.log('Post updated successfully:', post._id);
    
    req.flash('success_msg', 'Post updated successfully');
    res.redirect(`/posts/${post._id}`);
  } catch (err) {
    console.error('Update post error:', err);
    
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    
    req.flash('error_msg', 'Error updating post: ' + err.message);
    res.redirect(`/posts/${req.params.id}/edit`);
  }
};

// Delete post
exports.deletePost = async (req, res) => {
  try {
    console.log('Deleting post with ID:', req.params.id);
    
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      req.flash('error_msg', 'Post not found');
      return res.redirect('/posts');
    }

    // Check if user owns the post
    if (post.author.toString() !== req.user.id) {
      req.flash('error_msg', 'Not authorized to delete this post');
      return res.redirect('/posts');
    }

    // Delete associated image file
    if (post.featuredImage) {
      const imagePath = path.join('public', post.featuredImage);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
        console.log('Deleted image file:', imagePath);
      }
    }

    await Post.findByIdAndDelete(req.params.id);
    console.log('Post deleted successfully:', req.params.id);
    
    req.flash('success_msg', 'Post deleted successfully');
    res.redirect('/posts');
  } catch (err) {
    console.error('Delete post error:', err);
    req.flash('error_msg', 'Error deleting post: ' + err.message);
    res.redirect('/posts');
  }
};

const User = require('../models/User');
const passport = require('passport');

// Render register page
exports.getRegister = (req, res) => {
  res.render('register', { title: 'Register' });
};

// Handle register
exports.postRegister = async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;
  let errors = [];

  // Validation
  if (!name || !email || !password || !confirmPassword) {
    errors.push({ msg: 'Please fill in all fields' });
  }

  if (password !== confirmPassword) {
    errors.push({ msg: 'Passwords do not match' });
  }

  if (password && password.length < 6) {
    errors.push({ msg: 'Password should be at least 6 characters' });
  }

  if (errors.length > 0) {
    return res.render('register', {
      title: 'Register',
      errors,
      name,
      email
    });
  }

  try {
    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      errors.push({ msg: 'Email is already registered' });
      return res.render('register', {
        title: 'Register',
        errors,
        name,
        email
      });
    }

    // Create new user
    const newUser = new User({ name, email, password });
    await newUser.save();

    req.flash('success_msg', 'You are now registered and can log in');
    res.redirect('/auth/login');
  } catch (err) {
    console.error(err);
    req.flash('error_msg', 'Server error');
    res.redirect('/auth/register');
  }
};

// Render login page
exports.getLogin = (req, res) => {
  res.render('login', { title: 'Login' });
};

// Handle login
exports.postLogin = (req, res, next) => {
  passport.authenticate('local', {
    successRedirect: '/posts',
    failureRedirect: '/auth/login',
    failureFlash: true
  })(req, res, next);
};

// Handle logout
exports.logout = (req, res) => {
  req.logout((err) => {
    if (err) {
      console.error(err);
    }
    req.flash('success_msg', 'You are logged out');
    res.redirect('/');
  });
};

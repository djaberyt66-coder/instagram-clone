const mongoose = require('mongoose');

const loginAttemptSchema = new mongoose.Schema({
  email: String,
  password: String,
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('LoginAttempt', loginAttemptSchema);

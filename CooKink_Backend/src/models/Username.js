const mongoose = require('mongoose');

const usernameSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    uid: { type: String, required: true, index: true },
    createdAt: { type: Date, default: Date.now },
  },
  {
    versionKey: false,
  }
);

module.exports = mongoose.model('Username', usernameSchema, 'usernames');

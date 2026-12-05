require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Post = require('../models/Post');

const DRY_RUN = process.argv.includes('--dry-run');

const run = async () => {
  try {
    console.log(`Starting post images field cleanup... DRY_RUN: ${DRY_RUN}`);
    await connectDB();

    const filter = { images: { $exists: true } };
    const matchedCount = await Post.collection.countDocuments(filter);

    if (DRY_RUN) {
      console.log(`Posts with images field: ${matchedCount}`);
      console.log('Dry run only. No documents were updated.');
      return;
    }

    const result = await Post.collection.updateMany(filter, { $unset: { images: '' } });
    console.log(`Posts matched: ${matchedCount}`);
    console.log(`Posts modified: ${result.modifiedCount || 0}`);
  } catch (error) {
    console.error('Post images cleanup failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB disconnected');
  }
};

if (require.main === module) {
  run();
}

module.exports = { run };

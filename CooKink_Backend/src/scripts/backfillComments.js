require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Comment = require('../models/Comment');

const DRY_RUN = process.argv.includes('--dry-run');

const run = async () => {
  try {
    console.log(`Starting comment backfill... DRY_RUN: ${DRY_RUN}`);
    await connectDB();

    let scannedCount = 0;
    let rootCommentsNormalized = 0;
    let repliesBackfilled = 0;
    let skippedMissingParent = 0;

    const comments = await Comment.find().lean();
    console.log(`Found ${comments.length} comments to scan.`);

    // Quick map for parent lookups to avoid n+1 queries
    const commentMap = new Map();
    comments.forEach(c => commentMap.set(String(c._id), c));

    for (const comment of comments) {
      scannedCount++;

      // Root comments
      if (!comment.parentCommentId) {
        if (comment.replyToUserId !== null) {
          if (!DRY_RUN) {
            await Comment.updateOne(
              { _id: comment._id },
              { $set: { replyToUserId: null } }
            );
          }
          rootCommentsNormalized++;
        }
        continue;
      }

      // Reply comments
      if (comment.parentCommentId && !comment.replyToUserId) {
        const parent = commentMap.get(String(comment.parentCommentId));
        if (!parent) {
          console.warn(`[Skip] Parent comment ${comment.parentCommentId} not found for reply ${comment._id}`);
          skippedMissingParent++;
          continue;
        }

        if (!DRY_RUN) {
          await Comment.updateOne(
            { _id: comment._id },
            { $set: { replyToUserId: parent.userId } }
          );
        }
        repliesBackfilled++;
      }
    }

    console.log(`\n=== Backfill Summary ===`);
    console.log(`Mode: ${DRY_RUN ? 'DRY RUN' : 'WRITE'}`);
    console.log(`Scanned Comments: ${scannedCount}`);
    console.log(`Root Comments Normalized: ${rootCommentsNormalized}`);
    console.log(`Replies Backfilled: ${repliesBackfilled}`);
    console.log(`Skipped (Missing Parent): ${skippedMissingParent}`);
    console.log(`=========================`);

  } catch (err) {
    console.error('Backfill failed:', err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB disconnected');
  }
};

run();

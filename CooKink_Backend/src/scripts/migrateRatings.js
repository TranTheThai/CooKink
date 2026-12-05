require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const RecipeRating = require('../models/RecipeRating');
const RecipeRatingReply = require('../models/RecipeRatingReply');
const Like = require('../models/Like');
const Notification = require('../models/Notification');

const DRY_RUN = process.argv.includes('--dry-run');

const run = async () => {
  try {
    console.log(`Starting migration... DRY_RUN: ${DRY_RUN}`);
    await connectDB();

    let scannedCount = 0;
    let migratedCount = 0;
    let alreadyMigratedCount = 0;
    let skippedCount = 0;
    let conflictCount = 0;
    let backfilledContentStatusCount = 0;
    let backfilledRootCount = 0;
    let replyCountRecalculated = 0;
    let likeCountRecalculated = 0;
    let recipesRecalculated = 0;

    const replies = await RecipeRatingReply.find().lean();
    console.log(`Found ${replies.length} replies to migrate.`);

    for (const oldReply of replies) {
      scannedCount++;
      const rootRating = await RecipeRating.findById(oldReply.ratingId).lean();
      
      if (!rootRating) {
        console.warn(`[Skip] Root rating ${oldReply.ratingId} not found for reply ${oldReply._id}`);
        skippedCount++;
        continue;
      }

      // Check if equivalent already exists
      const equivalentExists = await RecipeRating.exists({
        parentRatingId: oldReply.ratingId,
        rootRatingId: oldReply.ratingId,
        userId: oldReply.userId,
        content: oldReply.content,
        createdAt: oldReply.createdAt,
      });

      if (equivalentExists) {
        console.log(`[Already Migrated] Equivalent reply for ${oldReply._id} already exists`);
        alreadyMigratedCount++;
        continue;
      }

      // Determine ID
      let newId = oldReply._id;
      const idConflict = await RecipeRating.exists({ _id: oldReply._id });
      if (idConflict) {
        newId = new mongoose.Types.ObjectId();
        console.log(`[Conflict] ID ${oldReply._id} exists, generating new ID: ${newId}`);
        conflictCount++;
      }

      const newDoc = {
        _id: newId,
        recipeId: oldReply.recipeId,
        userId: oldReply.userId,
        content: oldReply.content,
        rating: null,
        parentRatingId: oldReply.ratingId,
        rootRatingId: oldReply.ratingId,
        replyToUserId: rootRating.userId,
        likeCount: 0,
        replyCount: 0,
        contentStatus: 'active',
        reportCount: 0,
        createdAt: oldReply.createdAt,
        updatedAt: oldReply.updatedAt,
      };

      if (!DRY_RUN) {
        await RecipeRating.create(newDoc);
        if (idConflict) {
          // Map old like references and notification references if there's an ID conflict
          await Like.updateMany(
            { targetType: 'rating', targetId: oldReply._id },
            { $set: { targetId: newId } }
          );
          await Notification.updateMany(
            { targetType: 'recipe', entityType: 'rating_reply', entityId: oldReply._id },
            { $set: { entityId: newId } }
          );
        }
      }
      migratedCount++;
    }

    console.log(`Backfilling existing root ratings...`);
    const ratingsMissingStatus = await RecipeRating.find({
      contentStatus: { $exists: false }
    }).lean();

    for (const r of ratingsMissingStatus) {
      if (!DRY_RUN) {
        await RecipeRating.updateOne(
          { _id: r._id },
          { $set: { contentStatus: 'active' } }
        );
      }
      backfilledContentStatusCount++;
    }

    const rootsToBackfill = await RecipeRating.find({
      parentRatingId: { $exists: false },
      rating: { $ne: null }
    }).lean();

    for (const root of rootsToBackfill) {
      if (!DRY_RUN) {
        await RecipeRating.updateOne(
          { _id: root._id },
          { 
            $set: { 
              parentRatingId: null, 
              rootRatingId: null, 
              replyToUserId: null,
            }
          }
        );
      }
      backfilledRootCount++;
    }

    console.log(`Recalculating reply counts...`);
    if (!DRY_RUN) {
      // Reset all replyCounts to 0 first
      await RecipeRating.updateMany({}, { $set: { replyCount: 0 } });
      
      const directReplyStats = await RecipeRating.aggregate([
        { $match: { parentRatingId: { $ne: null }, contentStatus: { $ne: 'deleted' } } },
        { $group: { _id: '$parentRatingId', count: { $sum: 1 } } }
      ]);

      const threadReplyStats = await RecipeRating.aggregate([
        { $match: { rootRatingId: { $ne: null }, contentStatus: { $ne: 'deleted' } } },
        { $group: { _id: '$rootRatingId', count: { $sum: 1 } } }
      ]);

      // non-root replies replyCount = direct active children
      for (const stat of directReplyStats) {
        await RecipeRating.updateOne(
          { _id: stat._id, parentRatingId: { $ne: null } },
          { $set: { replyCount: stat.count } }
        );
        replyCountRecalculated++;
      }

      // root rating replyCount = total active replies in thread
      for (const stat of threadReplyStats) {
        await RecipeRating.updateOne(
          { _id: stat._id, parentRatingId: null },
          { $set: { replyCount: stat.count } }
        );
        replyCountRecalculated++;
      }
    } else {
      console.log(`[Dry Run] Skipping reply count recalculation`);
    }

    console.log(`Recalculating like counts...`);
    if (!DRY_RUN) {
      // Reset all likeCounts to 0 first
      await RecipeRating.updateMany({}, { $set: { likeCount: 0 } });
      
      const likeStats = await Like.aggregate([
        { $match: { targetType: 'rating' } },
        { $group: { _id: '$targetId', count: { $sum: 1 } } }
      ]);

      for (const stat of likeStats) {
        await RecipeRating.updateOne({ _id: stat._id }, { $set: { likeCount: stat.count } });
        likeCountRecalculated++;
      }
    } else {
      console.log(`[Dry Run] Skipping like count recalculation`);
    }

    console.log(`Recalculating recipe average ratings and counts...`);
    const uniqueRecipeIds = await RecipeRating.distinct('recipeId');
    
    if (!DRY_RUN) {
      const Recipe = require('../models/Recipe');
      for (const rId of uniqueRecipeIds) {
        const result = await RecipeRating.aggregate([
          {
            $match: {
              recipeId: rId,
              parentRatingId: null,
              rating: { $ne: null },
              contentStatus: { $nin: ['deleted', 'hidden'] },
            },
          },
          {
            $group: {
              _id: null,
              averageRating: { $avg: '$rating' },
              ratingCount: { $sum: 1 },
            },
          },
        ]);

        const averageRating = result.length > 0 ? Number(result[0].averageRating) : 0;
        const ratingCount = result.length > 0 ? Number(result[0].ratingCount) : 0;

        await Recipe.updateOne({ _id: rId }, { $set: { averageRating, ratingCount } });
        recipesRecalculated++;
      }
    } else {
      console.log(`[Dry Run] Skipping recipe stats recalculation`);
    }

    // Notifications update Note
    console.log(`\n[NOTE] Notifications: The script automatically handles ID mapping for rating_reply notifications only if there was an ID conflict.`);
    console.log(`If notifications with entityType='rating_reply' exist, they might need to be changed to entityType='rating' manually if Phase 1 refactoring requires them to perfectly match. For now, we are preserving them as is to avoid breaking existing queries.`);

    console.log(`\n=== Migration Summary ===`);
    console.log(`Mode: ${DRY_RUN ? 'DRY RUN' : 'WRITE'}`);
    console.log(`Scanned Replies: ${scannedCount}`);
    console.log(`Migrated: ${migratedCount}`);
    console.log(`Already Migrated: ${alreadyMigratedCount}`);
    console.log(`Skipped: ${skippedCount}`);
    console.log(`Conflicts: ${conflictCount}`);
    console.log(`Backfilled contentStatus: ${backfilledContentStatusCount}`);
    console.log(`Backfilled Roots: ${backfilledRootCount}`);
    console.log(`ReplyCount Recalculated: ${replyCountRecalculated}`);
    console.log(`LikeCount Recalculated: ${likeCountRecalculated}`);
    console.log(`Recipes Stats Recalculated: ${recipesRecalculated}`);
    console.log(`=========================`);

  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB disconnected');
  }
};

run();

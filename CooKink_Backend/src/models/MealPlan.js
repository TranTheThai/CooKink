const mongoose = require('mongoose');

const mealPlanItemSchema = new mongoose.Schema(
  {
    recipeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recipe',
      required: true,
    },
    order: {
      type: Number,
      default: 1,
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const mealPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    scheduledDate: {
      type: Date,
      required: true,
      index: true,
    },
    items: {
      type: [mealPlanItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

mealPlanSchema.index(
  { userId: 1, scheduledDate: 1 },
  { unique: true }
);

module.exports = mongoose.model('MealPlan', mealPlanSchema);

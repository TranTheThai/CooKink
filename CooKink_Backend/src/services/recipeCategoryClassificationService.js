const Recipe = require('../models/Recipe');
const Category = require('../models/Category');
const { callAiWithFallback, parseJsonPayload } = require('./aiClient');

const buildAiPrompt = (categories, recipe) => {
  const categoryStr = categories
    .map((c) => `- ${c.name} (slug: ${c.slug})`)
    .join('\n');

  const ingredientsStr = recipe.ingredientItems
    ? recipe.ingredientItems.map((i) => i.rawText).join(', ')
    : '';

  const stepsStr = recipe.steps
    ? recipe.steps.map((s) => s.text).join('\n')
    : '';

  return `
You are classifying a cooking recipe into existing categories.

Important rules:
- You must choose only from the provided category list.
- Do not create new categories.
- Choose 1 to 5 categories.
- Only choose categories that clearly match the recipe.
- If no category is suitable, return an empty array.
- Return JSON only.

Available categories:
${categoryStr}

Recipe:
Title: ${recipe.title}
Description: ${recipe.description || ''}
Ingredients: ${ingredientsStr}
Steps: ${stepsStr}
Cooking time: ${recipe.cookTimeMin || 0}
Servings: ${recipe.servings?.amount || 0} ${recipe.servings?.unit || ''}

Return JSON only:
{
  "categorySlugs": ["..."],
  "reason": "..."
}
  `.trim();
};

const classifyAndSaveRecipeCategories = async (recipeId) => {
  try {
    const recipe = await Recipe.findById(recipeId);
    if (!recipe) return;

    // Only classify if it has no categories and hasn't been auto-classified yet
    if (
      recipe.categories &&
      recipe.categories.length > 0
    ) {
      return;
    }
    if (recipe.categoryAutoClassifiedAt) return;
    if (!recipe.isPublic) return;

    const activeCategories = await Category.find({ isActive: true, deletedAt: null });
    if (activeCategories.length === 0) {
      // Set to none if there are no categories to choose from
      recipe.categories = [];
      recipe.categorySource = 'none';
      recipe.categoryAutoClassifiedAt = new Date();
      await recipe.save();
      return;
    }

    const prompt = buildAiPrompt(activeCategories, recipe);
    const messages = [{ role: 'user', content: prompt }];

    try {
      const aiContent = await callAiWithFallback({ messages, temperature: 0.1 });
      const payload = parseJsonPayload(aiContent);

      if (payload && Array.isArray(payload.categorySlugs)) {
        const selectedSlugs = payload.categorySlugs.map(s => s.toLowerCase().trim());
        const validCategoryIds = activeCategories
          .filter((c) => selectedSlugs.includes(c.slug))
          .map((c) => c._id)
          .slice(0, 5); // Limit to 5 max

        recipe.categories = validCategoryIds;
        recipe.categorySource = validCategoryIds.length > 0 ? 'ai' : 'none';
        recipe.categoryAutoClassifiedAt = new Date();
        await recipe.save();
      } else {
        throw new Error('Invalid JSON structure from AI');
      }
    } catch (aiError) {
      console.warn(`[classifyAndSaveRecipeCategories] AI failed for recipe ${recipeId}:`, aiError.message);
      // Fallback on failure
      recipe.categories = [];
      recipe.categorySource = 'none';
      recipe.categoryAutoClassifiedAt = new Date();
      await recipe.save();
    }
  } catch (error) {
    console.error('[classifyAndSaveRecipeCategories] error:', error);
  }
};

module.exports = {
  classifyAndSaveRecipeCategories,
};

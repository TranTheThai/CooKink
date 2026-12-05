const toFiniteNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const toNonEmptyString = (value) => (typeof value === 'string' ? value.trim() : '');

const countIngredientItems = (recipe) => {
  const fromIngredientItems = Array.isArray(recipe?.ingredientItems)
    ? recipe.ingredientItems.filter((item) => item?.type !== 'section').length
    : 0;
  if (fromIngredientItems > 0) return fromIngredientItems;

  const fromLegacyIngredients = Array.isArray(recipe?.ingredients) ? recipe.ingredients.length : 0;
  return fromLegacyIngredients;
};

const countSteps = (recipe) => (Array.isArray(recipe?.steps) ? recipe.steps.length : 0);

const countComplexTechniqueHits = (recipe) => {
  const stepText = Array.isArray(recipe?.steps)
    ? recipe.steps
        .map((step) => toNonEmptyString(step?.text))
        .filter(Boolean)
        .join(' ')
    : '';
  const text = `${toNonEmptyString(recipe?.title)} ${toNonEmptyString(recipe?.description)} ${stepText}`.toLowerCase();
  if (!text) return 0;

  const techniqueKeywords = [
    'hầm',
    'kho lâu',
    'ninh',
    'nhồi',
    'áp chảo',
    'chiên ngập dầu',
    'tempura',
    'sous vide',
    'lên men',
    'ủ bột',
    'caramel',
    'flambe',
  ];

  return techniqueKeywords.reduce((count, keyword) => (text.includes(keyword) ? count + 1 : count), 0);
};

const computeDifficulty = (recipe) => {
  if (!recipe || typeof recipe !== 'object') return 'Medium';

  const cookTimeMin = toFiniteNumber(recipe.cookTimeMin);
  const ingredientsCount = countIngredientItems(recipe);
  const stepsCount = countSteps(recipe);
  const techniqueHits = countComplexTechniqueHits(recipe);

  // Start at neutral baseline.
  let score = 1;

  if (cookTimeMin !== null && cookTimeMin > 0) {
    if (cookTimeMin <= 20) score += 0;
    else if (cookTimeMin <= 45) score += 1;
    else if (cookTimeMin <= 75) score += 2;
    else score += 3;
  }

  if (ingredientsCount > 0) {
    if (ingredientsCount <= 5) score += 0;
    else if (ingredientsCount <= 10) score += 1;
    else score += 2;
  }

  if (stepsCount > 0) {
    if (stepsCount <= 4) score += 0;
    else if (stepsCount <= 7) score += 1;
    else score += 2;
  }

  if (techniqueHits >= 3) score += 2;
  else if (techniqueHits >= 1) score += 1;

  if (score <= 2) return 'Easy';
  if (score <= 5) return 'Medium';
  return 'Hard';
};

const attachDifficultyToRecipe = (recipe) => {
  if (!recipe || typeof recipe !== 'object') return recipe;
  const { prepTimeMin: _prepTimeMin, ...cleanRecipe } = recipe;
  return {
    ...cleanRecipe,
    difficulty: computeDifficulty(recipe),
  };
};

const attachDifficultyToRecipes = (recipes) =>
  Array.isArray(recipes) ? recipes.map((recipe) => attachDifficultyToRecipe(recipe)) : [];

module.exports = {
  computeDifficulty,
  attachDifficultyToRecipe,
  attachDifficultyToRecipes,
};

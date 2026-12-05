const generateRecipeShortId = () => {
  // Generate random 9-digit string
  return Math.floor(100000000 + Math.random() * 900000000).toString();
};

const generateUniqueRecipeShortId = async (RecipeModel) => {
  for (let i = 0; i < 5; i++) {
    const shortId = generateRecipeShortId();
    const exists = await RecipeModel.exists({ shortId });
    if (!exists) return shortId;
  }
  throw new Error('Failed to generate unique recipe shortId');
};

module.exports = {
  generateRecipeShortId,
  generateUniqueRecipeShortId,
};

const Recipe = require('../models/Recipe');
const User = require('../models/User');
const mongoose = require('mongoose');
const RecipeRating = require('../models/RecipeRating');
const { attachDifficultyToRecipe, attachDifficultyToRecipes } = require('../utils/recipeDifficulty');
const { extractHashtags } = require('../utils/textUtils');
const { withActiveOrLegacyContentStatus } = require('../utils/contentStatus');
const {
  CREATED_AT_DESC_SORT,
  buildCreatedAtCursorFilter,
  formatCursorResponse,
  formatPageResponse,
  getCursorPage,
  normalizeCursorPagination,
  normalizePagePagination,
} = require('../utils/pagination');
const { recordViewHistory } = require('../services/viewHistoryService');
const { normalizeServings } = require('../utils/servingUtils');
const Category = require('../models/Category');
const { generateUniqueRecipeShortId } = require('../utils/shortIdUtils');
const { classifyAndSaveRecipeCategories } = require('../services/recipeCategoryClassificationService');
const { findRecipeByIdentifier } = require('../utils/recipeIdentity');
const { parseCookTimeToMinutes } = require('../utils/timeUtils');

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const RECIPE_MUTABLE_FIELDS = [
  'title',
  'description',
  'ingredientItems',
  'steps',
  'coverImageUrl',
  'images',
  'servings',
  'tags',
  'isPublic',
];

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

const toTrimmedString = (value) => (typeof value === 'string' ? value.trim() : '');

const toAmountOrNull = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const normalizeIngredientItems = (value) => {
  if (!Array.isArray(value)) return [];

  return value
    .map((item, index) => {
      if (!item || typeof item !== 'object') return null;
      const type = item.type === 'section' ? 'section' : item.type === 'ingredient' ? 'ingredient' : null;
      if (!type) return null;

      const id = toTrimmedString(item.id) || `ingredient-item-${index + 1}`;
      const order = index + 1;

      if (type === 'section') {
        const title = toTrimmedString(item.title);
        if (!title) return null;
        return { id, type, title, order };
      }

      const rawText = toTrimmedString(item.rawText);
      if (!rawText) return null;

      const parsed = Boolean(item.parsed);
      const amountText = toTrimmedString(item.amountText);
      const unit = toTrimmedString(item.unit);
      const ingredientName = toTrimmedString(item.ingredientName) || rawText;

      return {
        id,
        type,
        rawText,
        amount: parsed ? toAmountOrNull(item.amount) : null,
        amountText,
        unit,
        ingredientName,
        parsed,
        order,
      };
    })
    .filter(Boolean);
};

const applyPublishFieldsForPublicRecipe = (target) => {
  if (!target.publishedAt) target.publishedAt = new Date();
  if (typeof target.saveCount !== 'number') target.saveCount = 0;
  if (typeof target.averageRating !== 'number') target.averageRating = 0;
  if (typeof target.ratingCount !== 'number') target.ratingCount = 0;
};

const clearPublishFieldsForDraftRecipe = (target) => {
  target.set('publishedAt', undefined);
  target.set('saveCount', undefined);
  target.set('averageRating', undefined);
  target.set('ratingCount', undefined);
};

const isValidRecipeId = (id) => mongoose.isValidObjectId(id);

const mergeFilters = (filters) => {
  const cleanFilters = filters.filter((item) => item && Object.keys(item).length > 0);
  if (cleanFilters.length === 0) return {};
  if (cleanFilters.length === 1) return cleanFilters[0];
  return { $and: cleanFilters };
};

const getRecipeSortOption = (sort) => {
  if (sort === 'popular' || sort === 'recommended') {
    return {
      averageRating: -1,
      viewCount: -1,
      saveCount: -1,
      publishedAt: -1,
      createdAt: -1,
      _id: -1,
    };
  }

  if (sort === 'latest' || sort === 'newest') {
    return { publishedAt: -1, createdAt: -1, _id: -1 };
  }

  return CREATED_AT_DESC_SORT;
};

const buildSearchSortOption = (sort) => ({
  relevanceScore: -1,
  ...getRecipeSortOption(sort),
});

const buildIngredientKeywordMatchExpression = (escapedQuery) => ({
  $anyElementTrue: {
    $map: {
      input: { $ifNull: ['$ingredientItems', []] },
      as: 'ingredient',
      in: {
        $or: [
          {
            $regexMatch: {
              input: { $ifNull: ['$$ingredient.ingredientName', ''] },
              regex: escapedQuery,
              options: 'i',
            },
          },
          {
            $regexMatch: {
              input: { $ifNull: ['$$ingredient.rawText', ''] },
              regex: escapedQuery,
              options: 'i',
            },
          },
        ],
      },
    },
  },
});

const buildCategoryKeywordMatchExpression = (categoryIds) => {
  if (!Array.isArray(categoryIds) || categoryIds.length === 0) return false;

  return {
    $gt: [
      {
        $size: {
          $setIntersection: ['$categories', categoryIds],
        },
      },
      0,
    ],
  };
};

const buildRelevanceScoreStage = ({ query, escapedQuery, categoryIds }) => ({
  $addFields: {
    relevanceScore: {
      $add: [
        { $cond: [{ $eq: ['$shortId', query] }, 10000, 0] },
        {
          $cond: [
            {
              $regexMatch: {
                input: { $ifNull: ['$title', ''] },
                regex: escapedQuery,
                options: 'i',
              },
            },
            100,
            0,
          ],
        },
        { $cond: [buildIngredientKeywordMatchExpression(escapedQuery), 70, 0] },
        { $cond: [buildCategoryKeywordMatchExpression(categoryIds), 40, 0] },
      ],
    },
  },
});

const buildAuthorLookupStages = () => [
  {
    $lookup: {
      from: User.collection.name,
      let: { authorObjectId: '$authorId' },
      pipeline: [
        { $match: { $expr: { $eq: ['$_id', '$$authorObjectId'] } } },
        {
          $project: {
            uid: 1,
            displayName: 1,
            name: 1,
            username: 1,
            avatarUrl: 1,
            premium: 1,
          },
        },
      ],
      as: 'authorDoc',
    },
  },
  {
    $set: {
      authorId: {
        $ifNull: [{ $arrayElemAt: ['$authorDoc', 0] }, '$authorId'],
      },
    },
  },
  { $project: { authorDoc: 0, relevanceScore: 0 } },
];

const runRecipeSearchAggregation = async ({
  activeFilter,
  query,
  escapedQuery,
  categoryIds,
  sort,
  page,
  limit,
  skip,
}) => {
  const baseStages = [
    { $match: activeFilter },
    buildRelevanceScoreStage({ query, escapedQuery, categoryIds }),
    { $sort: buildSearchSortOption(sort) },
  ];

  if (Number.isFinite(skip) && Number.isFinite(limit)) {
    const [result = { items: [], total: [] }] = await Recipe.aggregate([
      ...baseStages,
      {
        $facet: {
          items: [
            { $skip: skip },
            { $limit: limit },
            ...buildAuthorLookupStages(),
          ],
          total: [{ $count: 'count' }],
        },
      },
    ]);

    const total = result.total?.[0]?.count || 0;
    return {
      items: result.items || [],
      page,
      limit,
      total,
    };
  }

  const items = await Recipe.aggregate([...baseStages, ...buildAuthorLookupStages()]);
  return { items };
};

const validateRecipeImages = (payload, isPremium) => {
  const MAX_GALLERY_IMAGES = isPremium ? 3 : 1;
  const MAX_STEP_IMAGES = isPremium ? 3 : 1;
  const MAX_TOTAL_IMAGES = isPremium ? 40 : 15;

  let totalImages = 0;

  if (payload.images && Array.isArray(payload.images)) {
    if (payload.images.length > MAX_GALLERY_IMAGES) {
      return `Chỉ được phép tải lên tối đa ${MAX_GALLERY_IMAGES} ảnh món ăn.`;
    }
    totalImages += payload.images.length;
  } else if (payload.coverImageUrl) {
    totalImages += 1;
  }

  if (payload.steps && Array.isArray(payload.steps)) {
    for (const step of payload.steps) {
      let stepImagesCount = 0;
      if (step.stepImages && Array.isArray(step.stepImages)) {
        stepImagesCount += step.stepImages.length;
      }
      if (stepImagesCount > MAX_STEP_IMAGES) {
        return `Mỗi bước nấu chỉ được tải lên tối đa ${MAX_STEP_IMAGES} ảnh.`;
      }
      totalImages += stepImagesCount;
    }
  }

  if (totalImages > MAX_TOTAL_IMAGES) {
    return `Tổng số ảnh của công thức không được vượt quá ${MAX_TOTAL_IMAGES} ảnh.`;
  }

  return null;
};

const validateCategories = async (categoryIds) => {
  if (!Array.isArray(categoryIds)) return { valid: false, message: 'Categories must be an array' };
  if (categoryIds.length > 5) return { valid: false, message: 'Maximum 5 categories allowed' };
  
  const uniqueIds = [...new Set(categoryIds)];
  const validObjectIds = uniqueIds.filter(id => mongoose.isValidObjectId(id));
  
  if (uniqueIds.length !== validObjectIds.length) {
    return { valid: false, message: 'Invalid category IDs provided' };
  }
  
  if (validObjectIds.length === 0) return { valid: true, ids: [] };
  
  const activeCategories = await Category.find({ 
    _id: { $in: validObjectIds }, 
    isActive: true, 
    deletedAt: null 
  });
  
  if (activeCategories.length !== validObjectIds.length) {
    return { valid: false, message: 'One or more categories are invalid, inactive, or deleted' };
  }
  
  return { valid: true, ids: validObjectIds };
};

const listRecipes = async (req, res) => {
  try {
    const { owner, author, status, search, cookTimeMin, cookTimeGt, tags, includeIngredients, excludeIngredients, categoryId } = req.query;
    const filter = {};
    const ownerParam = typeof owner === 'string' ? owner.trim() : '';
    const authorParam = typeof author === 'string' ? author.trim() : '';

    if (ownerParam === 'me') {
      if (!req.user) return res.status(401).json({ message: 'Missing token' });
      filter.authorId = new mongoose.Types.ObjectId(req.user.id);
      if (status === 'public') {
        filter.isPublic = true;
      } else if (status === 'private') {
        filter.isPublic = false;
      }
    } else if (authorParam) {
      if (!isValidRecipeId(authorParam)) {
        if (req.query.cursor !== undefined) {
          return res.status(200).json(formatCursorResponse({ items: [], nextCursor: null, hasMore: false }));
        }

        if (req.query.page !== undefined || req.query.limit !== undefined) {
          const { page, limit } = normalizePagePagination({
            page: req.query.page,
            limit: req.query.limit,
          });
          return res.status(200).json(
            formatPageResponse({
              items: [],
              page,
              limit,
              total: 0,
            })
          );
        }

        return res.status(200).json([]);
      }

      filter.authorId = new mongoose.Types.ObjectId(authorParam);
      filter.isPublic = true;
    } else {
      filter.isPublic = true;
    }

    const query = String(search || '').trim();
    let searchMeta = null;
    if (query) {
      const escapedQuery = escapeRegex(query);
      const orConditions = [
        { title: { $regex: escapedQuery, $options: 'i' } },
        { 'ingredientItems.ingredientName': { $regex: escapedQuery, $options: 'i' } },
        { 'ingredientItems.rawText': { $regex: escapedQuery, $options: 'i' } },
      ];
      let matchingCategoryIds = [];

      if (/^\d{9}$/.test(query)) {
        orConditions.push({ shortId: query });
      }

      try {
        const categoryQuery = { $regex: escapedQuery, $options: 'i' };
        const matchingCategories = await Category.find({
          isActive: true,
          deletedAt: null,
          $or: [{ name: categoryQuery }, { slug: categoryQuery }],
        }).select('_id').lean();

        if (matchingCategories && matchingCategories.length > 0) {
          matchingCategoryIds = matchingCategories.map((category) => category._id);
          orConditions.push({ categories: { $in: matchingCategoryIds } });
        }
      } catch (catErr) {
        console.error('[recipes:listRecipes] error finding categories for search', catErr);
      }

      filter.$or = orConditions;
      searchMeta = {
        query,
        escapedQuery,
        categoryIds: matchingCategoryIds,
      };
    }

    if (cookTimeMin) {
      const parsedTime = Number(cookTimeMin);
      if (Number.isFinite(parsedTime)) {
        filter.cookTimeMin = { ...(filter.cookTimeMin || {}), $lte: parsedTime };
      }
    }

    if (cookTimeGt) {
      const parsedTime = Number(cookTimeGt);
      if (Number.isFinite(parsedTime)) {
        filter.cookTimeMin = { ...(filter.cookTimeMin || {}), $gt: parsedTime };
      }
    }

    if (tags) {
      const parsedTags = typeof tags === 'string' ? tags.split(',').map((t) => t.trim()).filter(Boolean) : tags;
      if (Array.isArray(parsedTags) && parsedTags.length > 0) {
        filter.tags = { $in: parsedTags };
      }
    }

    if (includeIngredients || excludeIngredients) {
      filter['ingredientItems.ingredientName'] = {};
      if (includeIngredients) {
        const parsedIncludes = typeof includeIngredients === 'string' ? includeIngredients.split(',').map(t => t.trim()).filter(Boolean) : includeIngredients;
        if (Array.isArray(parsedIncludes) && parsedIncludes.length > 0) {
          filter['ingredientItems.ingredientName'].$all = parsedIncludes.map(ing => new RegExp(escapeRegex(ing), 'i'));
        }
      }
      if (excludeIngredients) {
        const parsedExcludes = typeof excludeIngredients === 'string' ? excludeIngredients.split(',').map(t => t.trim()).filter(Boolean) : excludeIngredients;
        if (Array.isArray(parsedExcludes) && parsedExcludes.length > 0) {
          filter['ingredientItems.ingredientName'].$nin = parsedExcludes.map(ing => new RegExp(escapeRegex(ing), 'i'));
        }
      }
      if (Object.keys(filter['ingredientItems.ingredientName']).length === 0) {
        delete filter['ingredientItems.ingredientName'];
      }
    }

    if (categoryId) {
      if (!isValidRecipeId(categoryId)) {
        return res.status(400).json({ message: 'Invalid categoryId' });
      }
      filter.categories = new mongoose.Types.ObjectId(categoryId);
    }

    const activeFilter = withActiveOrLegacyContentStatus(filter);
    const wantsCursorPagination = req.query.cursor !== undefined;
    const wantsPagePagination =
      req.query.page !== undefined || req.query.limit !== undefined;

    const sortOption = getRecipeSortOption(req.query.sort) || CREATED_AT_DESC_SORT;

    if (wantsCursorPagination) {
      const { cursor, limit } = normalizeCursorPagination({
        cursor: req.query.cursor,
        limit: req.query.limit,
      });
      const cursorFilter = mergeFilters([activeFilter, buildCreatedAtCursorFilter(cursor)]);
      const rows = await Recipe.find(cursorFilter)
        .populate('authorId', 'uid displayName name username avatarUrl premium')
        .sort(sortOption)
        .limit(limit + 1);
      const cursorPage = getCursorPage(rows, limit);
      const payload = attachDifficultyToRecipes(cursorPage.items.map((item) => item.toObject()));

      return res.status(200).json(
        formatCursorResponse({
          items: payload,
          nextCursor: cursorPage.nextCursor,
          hasMore: cursorPage.hasMore,
        })
      );
    }

    if (wantsPagePagination) {
      const { page, limit, skip } = normalizePagePagination({
        page: req.query.page,
        limit: req.query.limit,
      });

      if (searchMeta) {
        const result = await runRecipeSearchAggregation({
          activeFilter,
          query: searchMeta.query,
          escapedQuery: searchMeta.escapedQuery,
          categoryIds: searchMeta.categoryIds,
          sort: req.query.sort,
          page,
          limit,
          skip,
        });
        const payload = attachDifficultyToRecipes(result.items);

        return res.status(200).json(
          formatPageResponse({
            items: payload,
            page,
            limit,
            total: result.total,
          })
        );
      }

      const [total, items] = await Promise.all([
        Recipe.countDocuments(activeFilter),
        Recipe.find(activeFilter)
          .populate('authorId', 'uid displayName name username avatarUrl premium')
          .sort(sortOption)
          .skip(skip)
          .limit(limit),
      ]);
      const payload = attachDifficultyToRecipes(items.map((item) => item.toObject()));

      return res.status(200).json(
        formatPageResponse({
          items: payload,
          page,
          limit,
          total,
        })
      );
    }

    if (searchMeta) {
      const result = await runRecipeSearchAggregation({
        activeFilter,
        query: searchMeta.query,
        escapedQuery: searchMeta.escapedQuery,
        categoryIds: searchMeta.categoryIds,
        sort: req.query.sort,
      });
      const payload = attachDifficultyToRecipes(result.items);
      return res.status(200).json(payload);
    }

    const items = await Recipe.find(activeFilter)
      .populate('authorId', 'uid displayName name username avatarUrl premium')
      .sort(sortOption);
    const payload = attachDifficultyToRecipes(items.map((item) => item.toObject()));
    res.status(200).json(payload);
  } catch (error) {
    console.error('[recipes:listRecipes] error', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getRecipe = async (req, res) => {
  try {
    const { id } = req.params;

    const recipe = await findRecipeByIdentifier(id, (query) =>
      query.populate(
        'authorId',
        'uid displayName name username avatarUrl premium'
      ).populate('categories', 'name slug')
    );

    if (!recipe || recipe.isDeleted || recipe.contentStatus === 'deleted') {
      return res.status(404).json({ message: 'Not found' });
    }
    const recipeAuthorId = String(recipe.authorId?._id || recipe.authorId || '');
    if (
      !recipe.isPublic &&
      (!req.user || recipeAuthorId !== String(req.user.id))
    ) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const payload = attachDifficultyToRecipe(recipe.toObject());
    if (req.user?.id) {
      const viewerRating = await RecipeRating.findOne({ userId: req.user.id, recipeId: recipe._id }).select('rating').lean();
      payload.viewerRating = Number(viewerRating?.rating || 0);

      // Record view history asynchronously
      recordViewHistory({
        userId: req.user.id,
        targetType: 'recipe',
        targetId: recipe._id
      }).catch(err => console.error('Failed to record recipe view history:', err));
    }
    res.status(200).json(payload);
  } catch (error) {
    console.error('[recipes:getRecipe] error', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const createRecipe = async (req, res) => {
  try {
    const payload = { authorId: req.user.id };

    RECIPE_MUTABLE_FIELDS.forEach((field) => {
      if (hasOwn(req.body, field)) payload[field] = req.body[field];
    });

    if (hasOwn(req.body, 'servings')) {
      payload.servings = normalizeServings(req.body.servings);
    }

    if (hasOwn(req.body, 'cookTimeMin')) {
      const cookTimeRaw = req.body.cookTimeMin;
      if (cookTimeRaw !== undefined && cookTimeRaw !== null && cookTimeRaw !== '') {
        const parsedTime = parseCookTimeToMinutes(cookTimeRaw);
        if (parsedTime === undefined) {
          return res.status(400).json({ message: "Thời gian nấu không hợp lệ. Ví dụ hợp lệ: 45 phút, 1 tiếng, 1 giờ 30 phút." });
        }
        payload.cookTimeMin = parsedTime;
      }
    }

    if (typeof payload.description === 'string') {
      payload.tags = extractHashtags(payload.description);
    } else {
      payload.tags = [];
    }

    if (hasOwn(req.body, 'ingredientItems')) {
      payload.ingredientItems = normalizeIngredientItems(req.body.ingredientItems);
    }

    if (hasOwn(req.body, 'categories')) {
      const categoryValidation = await validateCategories(req.body.categories);
      if (!categoryValidation.valid) {
        return res.status(400).json({ message: categoryValidation.message });
      }
      payload.categories = categoryValidation.ids;
      payload.categorySource = categoryValidation.ids.length > 0 ? 'user' : 'none';
    } else {
      payload.categories = [];
      payload.categorySource = 'none';
    }

    if (typeof payload.isPublic !== 'boolean') payload.isPublic = false;
    if (payload.isPublic) {
      applyPublishFieldsForPublicRecipe(payload);
    }

    payload.shortId = await generateUniqueRecipeShortId(Recipe);

    const user = await User.findById(req.user.id).select('premium').lean();
    const isPremium = Boolean(user?.premium?.isActive);

    const errorMessage = validateRecipeImages(payload, isPremium);
    if (errorMessage) {
      return res.status(400).json({ message: errorMessage });
    }

    const recipe = new Recipe(payload);
    if (!recipe.isPublic) {
      clearPublishFieldsForDraftRecipe(recipe);
    }
    await recipe.save();

    if (recipe.isPublic && (!recipe.categories || recipe.categories.length === 0)) {
      classifyAndSaveRecipeCategories(recipe._id);
    }

    res.status(201).json(attachDifficultyToRecipe(recipe.toObject()));
  } catch (error) {
    console.error('[recipes:createRecipe] error', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const updateRecipe = async (req, res) => {
  try {
    const { id } = req.params;

    const recipe = await findRecipeByIdentifier(id);
    if (!recipe || recipe.isDeleted || recipe.contentStatus === 'deleted') {
      return res.status(404).json({ message: 'Not found' });
    }
    if (String(recipe.authorId) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    RECIPE_MUTABLE_FIELDS.forEach((field) => {
      if (hasOwn(req.body, field)) {
        recipe[field] = req.body[field];
      }
    });

    if (hasOwn(req.body, 'servings')) {
      recipe.servings = normalizeServings(req.body.servings);
    }

    if (hasOwn(req.body, 'cookTimeMin')) {
      const cookTimeRaw = req.body.cookTimeMin;
      if (cookTimeRaw === null || cookTimeRaw === '') {
        recipe.cookTimeMin = undefined;
      } else if (cookTimeRaw !== undefined) {
        const parsedTime = parseCookTimeToMinutes(cookTimeRaw);
        if (parsedTime === undefined) {
          return res.status(400).json({ message: "Thời gian nấu không hợp lệ. Ví dụ hợp lệ: 45 phút, 1 tiếng, 1 giờ 30 phút." });
        }
        recipe.cookTimeMin = parsedTime;
      }
    }

    if (hasOwn(req.body, 'description')) {
      if (typeof req.body.description === 'string' && req.body.description !== '') {
        recipe.tags = extractHashtags(req.body.description);
      } else {
        recipe.tags = [];
      }
    }

    if (hasOwn(req.body, 'ingredientItems')) {
      recipe.ingredientItems = normalizeIngredientItems(req.body.ingredientItems);
    }

    if (hasOwn(req.body, 'categories')) {
      const categoryValidation = await validateCategories(req.body.categories);
      if (!categoryValidation.valid) {
        return res.status(400).json({ message: categoryValidation.message });
      }
      recipe.categories = categoryValidation.ids;
      recipe.categorySource = categoryValidation.ids.length > 0 ? 'user' : 'none';
      // If user updates categories, clear the AI auto-classified timestamp so we don't re-classify improperly if they empty it later
      if (categoryValidation.ids.length > 0) {
        recipe.categoryAutoClassifiedAt = null;
      }
    }

    const user = await User.findById(req.user.id).select('premium').lean();
    const isPremium = Boolean(user?.premium?.isActive);

    const errorMessage = validateRecipeImages(recipe, isPremium);
    if (errorMessage) {
      return res.status(400).json({ message: errorMessage });
    }

    if (recipe.isPublic) {
      applyPublishFieldsForPublicRecipe(recipe);
    } else {
      clearPublishFieldsForDraftRecipe(recipe);
    }
    await recipe.save();

    if (recipe.isPublic && (!recipe.categories || recipe.categories.length === 0) && !recipe.categoryAutoClassifiedAt) {
      classifyAndSaveRecipeCategories(recipe._id);
    }

    res.status(200).json(attachDifficultyToRecipe(recipe.toObject()));
  } catch (error) {
    console.error('[recipes:updateRecipe] error', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const deleteRecipe = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidRecipeId(id)) {
      return res.status(400).json({ message: 'Invalid recipe id' });
    }

    const recipe = await Recipe.findById(id);
    if (!recipe || recipe.isDeleted || recipe.contentStatus === 'deleted') {
      return res.status(404).json({ message: 'Not found' });
    }
    if (String(recipe.authorId) !== String(req.user.id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    recipe.isDeleted = true;
    recipe.contentStatus = 'deleted';
    recipe.isPublic = false;
    await recipe.save();
    res.status(200).json({ deleted: true, mode: 'soft', recipeId: id });
  } catch (error) {
    console.error('[recipes:deleteRecipe] error', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { listRecipes, getRecipe, createRecipe, updateRecipe, deleteRecipe };

const mongoose = require('mongoose');
const Post = require('../models/Post');
const Recipe = require('../models/Recipe');
const Follow = require('../models/Follow');
const { attachDifficultyToRecipe } = require('../utils/recipeDifficulty');
const { extractHashtags } = require('../utils/textUtils');
const {
  NOT_SOFT_DELETED_FILTER,
  withActiveOrLegacyContentStatus,
  withNotSoftDeleted,
} = require('../utils/contentStatus');
const { getLikedTargetIds, hasUserLikedTarget } = require('./likeService');
const {
  buildPostAccessFilter,
  canViewPost,
  normalizePostVisibility,
} = require('./postVisibilityService');
const {
  CREATED_AT_DESC_SORT,
  buildCreatedAtCursorFilter,
  formatCursorResponse,
  formatPageResponse,
  getCursorPage,
  normalizeCursorPagination,
  normalizePagePagination,
} = require('../utils/pagination');

const VALID_RECIPE_LAYOUTS = new Set(['horizontal-grid', 'image-grid', 'featured', 'stack']);
const VALID_FEED_TYPES = new Set(['for-you', 'latest', 'following', 'trending']);
const DEFAULT_FEED_TYPE = 'latest';
const FOR_YOU_RECENCY_WINDOW_DAYS = 14;
const FOR_YOU_ENGAGEMENT_NORMALIZER = 100;
const FOR_YOU_MIN_CANDIDATES = 60;
const FOR_YOU_MAX_CANDIDATES = 300;
const FOR_YOU_RECENT_RATIO = 0.4;
const FOR_YOU_FOLLOWING_RATIO = 0.3;

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FOR_YOU_TRENDING_RATIO = 0.3;
const FOR_YOU_TRENDING_WINDOW_DAYS = 30;
const FOR_YOU_TRENDING_SCAN_MAX = 160;
const FOR_YOU_TRENDING_SCAN_MULTIPLIER = 4;
const DAY_MS = 24 * 60 * 60 * 1000;
const FEED_CANDIDATE_SELECT =
  '_id authorId createdAt likeCount likesCount commentCount commentsCount saveCount savesCount ' +
  'shareCount sharesCount viewCount viewsCount views';

const POST_POPULATE = [
  { path: 'authorId', select: 'uid displayName name username avatarUrl email bio createdAt updatedAt premium' },
  {
    path: 'recipeIds',
    match: NOT_SOFT_DELETED_FILTER,
    select:
      'title name description coverImageUrl images cookTimeMin cookTime cookingTime servings servingsText shortId ' +
      'isPublic authorId saveCount averageRating ratingCount views viewCount ingredientItems ingredients steps tags createdAt updatedAt',
    populate: {
      path: 'authorId',
      select: 'uid displayName name username avatarUrl premium',
    },
  },
];

const normalizeFeedType = (feedType) => {
  const normalized = String(feedType || '').trim().toLowerCase();
  return VALID_FEED_TYPES.has(normalized) ? normalized : DEFAULT_FEED_TYPE;
};

const isTransactionNotSupportedError = (error) => {
  const message = String(error?.message || '').toLowerCase();
  return (
    message.includes('transaction numbers are only allowed on a replica set member or mongos') ||
    message.includes('replica set') ||
    message.includes('mongos')
  );
};

const buildSessionOptions = (session) => (session ? { session } : undefined);

const normalizeRecipeLayout = (value) => {
  if (typeof value !== 'string') return 'horizontal-grid';
  const normalized = value.trim().toLowerCase();
  if (!normalized) return 'horizontal-grid';
  return VALID_RECIPE_LAYOUTS.has(normalized) ? normalized : 'horizontal-grid';
};

const normalizeRecipeIds = (recipeIds) => {
  if (!Array.isArray(recipeIds)) return [];
  return recipeIds
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (!item || typeof item !== 'object') return '';
      return String(item._id || item.id || '').trim();
    })
    .filter(Boolean);
};

const mergeFilters = (filters) => {
  const cleanFilters = filters.filter((item) => item && Object.keys(item).length > 0);
  if (cleanFilters.length === 0) return {};
  if (cleanFilters.length === 1) return cleanFilters[0];
  return { $and: cleanFilters };
};

const attachLikedStateToPosts = async (items, currentUserId) => {
  if (!Array.isArray(items)) return [];

  if (!currentUserId) {
    return items.map((item) => ({
      ...item,
      liked: false,
    }));
  }

  const postIds = items
    .map((item) => item?._id)
    .filter(Boolean);

  if (postIds.length === 0) {
    return items.map((item) => ({
      ...item,
      liked: false,
    }));
  }

  const likedSet = await getLikedTargetIds({
    targetType: 'post',
    targetIds: postIds,
    userId: currentUserId,
  });
  return items.map((item) => ({
    ...item,
    liked: likedSet.has(String(item?._id)),
  }));
};

const attachDifficultyToPostRecipes = (post) => {
  if (!post || typeof post !== 'object') return post;
  if (!Array.isArray(post.recipeIds)) return post;
  return {
    ...post,
    recipeIds: post.recipeIds.filter(Boolean).map((recipe) => attachDifficultyToRecipe(recipe)),
  };
};

const getFollowedUserIds = async (currentUserId) => {
  if (!currentUserId) return [];

  const rows = await Follow.find({
    follower: currentUserId,
    status: 'active',
  })
    .select('following')
    .lean();

  return rows.map((item) => item.following).filter(Boolean);
};

const createEmptyPostPage = (page, limit) =>
  formatPageResponse({
    items: [],
    page,
    limit,
    total: 0,
  });

const createEmptyPostCursor = () =>
  formatCursorResponse({
    items: [],
    nextCursor: null,
    hasMore: false,
  });

const firstAvailableNumber = (fieldNames, fallback = 0) =>
  fieldNames.reduceRight((acc, fieldName) => ({ $ifNull: [`$${fieldName}`, acc] }), fallback);

const buildEngagementScoreExpression = () => ({
  $add: [
    { $multiply: [firstAvailableNumber(['likeCount', 'likesCount']), 1] },
    { $multiply: [firstAvailableNumber(['commentCount', 'commentsCount']), 3] },
    { $multiply: [firstAvailableNumber(['saveCount', 'savesCount']), 4] },
    { $multiply: [firstAvailableNumber(['shareCount', 'sharesCount']), 5] },
    { $multiply: [firstAvailableNumber(['viewCount', 'viewsCount', 'views']), 0.1] },
  ],
});

const clampNumber = (value, min, max) => Math.min(Math.max(value, min), max);

const getDateTimestamp = (value) => {
  if (!value) return 0;
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
};

const getFirstNumber = (item, fieldNames) => {
  for (const fieldName of fieldNames) {
    const value = Number(item?.[fieldName]);
    if (Number.isFinite(value)) return value;
  }

  return 0;
};

const getPostEngagementRaw = (post) =>
  getFirstNumber(post, ['likeCount', 'likesCount']) +
  getFirstNumber(post, ['commentCount', 'commentsCount']) * 3 +
  getFirstNumber(post, ['saveCount', 'savesCount']) * 4 +
  getFirstNumber(post, ['shareCount', 'sharesCount']) * 5 +
  getFirstNumber(post, ['viewCount', 'viewsCount', 'views']) * 0.1;

const getPostEngagementScore = (post) =>
  clampNumber(getPostEngagementRaw(post) / FOR_YOU_ENGAGEMENT_NORMALIZER, 0, 1);

const getPostRecencyScore = (post, now) => {
  const createdAtTimestamp = getDateTimestamp(post?.createdAt);
  if (!createdAtTimestamp) return 0;

  const ageDays = Math.max(0, (now.getTime() - createdAtTimestamp) / DAY_MS);
  return clampNumber(1 - ageDays / FOR_YOU_RECENCY_WINDOW_DAYS, 0, 1);
};

const getAuthorIdString = (post) => {
  const authorId = post?.authorId?._id || post?.authorId;
  return authorId ? String(authorId) : '';
};

const getForYouCandidateScore = (post, followedIdSet, now) => {
  const recencyScore = getPostRecencyScore(post, now);
  const engagementScore = getPostEngagementScore(post);
  const relationshipScore = followedIdSet.has(getAuthorIdString(post)) ? 1 : 0;

  return recencyScore * 0.4 + engagementScore * 0.35 + relationshipScore * 0.25;
};

const comparePostsByCreatedAtDesc = (left, right) => {
  const rightCreatedAt = getDateTimestamp(right?.createdAt);
  const leftCreatedAt = getDateTimestamp(left?.createdAt);
  if (rightCreatedAt !== leftCreatedAt) return rightCreatedAt - leftCreatedAt;

  return String(right?._id || '').localeCompare(String(left?._id || ''));
};

const compareForYouCandidates = (left, right) => {
  if (right.score !== left.score) return right.score - left.score;
  return comparePostsByCreatedAtDesc(left.post, right.post);
};

const dedupeCandidatePosts = (candidateGroups) => {
  const candidatesById = new Map();

  candidateGroups.flat().forEach((post) => {
    const id = post?._id ? String(post._id) : '';
    if (!id || candidatesById.has(id)) return;
    candidatesById.set(id, post);
  });

  return Array.from(candidatesById.values());
};

const getForYouCandidateLimits = ({ safeLimit, skip }) => {
  const requestedCount = skip + safeLimit + 1;
  const candidateTarget = Math.min(
    Math.max(requestedCount * 3, FOR_YOU_MIN_CANDIDATES),
    FOR_YOU_MAX_CANDIDATES
  );

  return {
    requestedCount,
    candidateTarget,
    recentLimit: Math.ceil(candidateTarget * FOR_YOU_RECENT_RATIO),
    followingLimit: Math.ceil(candidateTarget * FOR_YOU_FOLLOWING_RATIO),
    trendingLimit: Math.ceil(candidateTarget * FOR_YOU_TRENDING_RATIO),
  };
};

const fetchRecentPostCandidates = ({ activeFilter, limit }) => {
  if (limit <= 0) return Promise.resolve([]);

  return Post.find(activeFilter)
    .sort(CREATED_AT_DESC_SORT)
    .limit(limit)
    .select(FEED_CANDIDATE_SELECT)
    .lean();
};

const fetchFollowingPostCandidates = ({ activeFilter, followedUserIds, limit }) => {
  if (limit <= 0 || followedUserIds.length === 0) return Promise.resolve([]);

  return Post.find(mergeFilters([activeFilter, { authorId: { $in: followedUserIds } }]))
    .sort(CREATED_AT_DESC_SORT)
    .limit(limit)
    .select(FEED_CANDIDATE_SELECT)
    .lean();
};

const fetchTrendingPostCandidates = async ({ activeFilter, limit, now }) => {
  if (limit <= 0) return [];

  const since = new Date(now.getTime() - FOR_YOU_TRENDING_WINDOW_DAYS * DAY_MS);
  const scanLimit = Math.min(
    Math.max(limit * FOR_YOU_TRENDING_SCAN_MULTIPLIER, FOR_YOU_MIN_CANDIDATES),
    FOR_YOU_TRENDING_SCAN_MAX
  );

  const rows = await Post.find(mergeFilters([activeFilter, { createdAt: { $gte: since } }]))
    .sort(CREATED_AT_DESC_SORT)
    .limit(scanLimit)
    .select(FEED_CANDIDATE_SELECT)
    .lean();

  return rows
    .sort((left, right) => {
      const engagementDiff = getPostEngagementRaw(right) - getPostEngagementRaw(left);
      if (engagementDiff !== 0) return engagementDiff;
      return comparePostsByCreatedAtDesc(left, right);
    })
    .slice(0, limit);
};

const fetchPostsByOrderedIds = async (ids) => {
  if (ids.length === 0) return [];

  const posts = await Post.find({ _id: { $in: ids } })
    .populate(POST_POPULATE)
    .lean();
  const postsById = new Map(posts.map((item) => [String(item._id), item]));
  return ids.map((id) => postsById.get(String(id))).filter(Boolean);
};

const formatRankedPostPageResponse = ({ items, page, limit, hasMore }) => {
  const total = (page - 1) * limit + items.length + (hasMore ? 1 : 0);
  return {
    items,
    data: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: page + (hasMore ? 1 : 0),
      hasMore,
    },
  };
};

const listRankedPosts = async ({
  activeFilter,
  currentUserId,
  safePage,
  safeLimit,
  skip,
}) => {
  const engagementScore = buildEngagementScoreExpression();
  const rankedLimit = safeLimit + 1;

  const rankedRows = await Post.aggregate([
    { $match: activeFilter },
    { $addFields: { _feedScore: engagementScore } },
    { $sort: { _feedScore: -1, createdAt: -1, _id: -1 } },
    { $skip: skip },
    { $limit: rankedLimit },
    { $project: { _id: 1 } },
  ]);

  const hasMore = rankedRows.length > safeLimit;
  const pageRows = hasMore ? rankedRows.slice(0, safeLimit) : rankedRows;
  const items = await fetchPostsByOrderedIds(pageRows.map((item) => item._id));
  const normalizedItems = await attachLikedStateToPosts(items, currentUserId);
  const enrichedItems = normalizedItems.map((item) => attachDifficultyToPostRecipes(item));

  return formatRankedPostPageResponse({
    items: enrichedItems,
    page: safePage,
    limit: safeLimit,
    hasMore,
  });
};

const listHybridForYouPosts = async ({
  activeFilter,
  currentUserId,
  followedUserIds = [],
  safePage,
  safeLimit,
  skip,
}) => {
  const now = new Date();
  const followedIdSet = new Set(followedUserIds.map((id) => String(id)));
  const {
    requestedCount,
    candidateTarget,
    recentLimit,
    followingLimit,
    trendingLimit,
  } = getForYouCandidateLimits({ safeLimit, skip });

  const [recentCandidates, followingCandidates, trendingCandidates] = await Promise.all([
    fetchRecentPostCandidates({ activeFilter, limit: recentLimit }),
    fetchFollowingPostCandidates({ activeFilter, followedUserIds, limit: followingLimit }),
    fetchTrendingPostCandidates({ activeFilter, limit: trendingLimit, now }),
  ]);

  let candidateGroups = [recentCandidates, followingCandidates, trendingCandidates];
  let candidates = dedupeCandidatePosts(candidateGroups);

  if (candidates.length < requestedCount && recentLimit < candidateTarget) {
    const fallbackRecentCandidates = await fetchRecentPostCandidates({
      activeFilter,
      limit: candidateTarget,
    });
    candidateGroups = [...candidateGroups, fallbackRecentCandidates];
    candidates = dedupeCandidatePosts(candidateGroups);
  }

  const rankedCandidates = candidates
    .map((post) => ({
      post,
      score: getForYouCandidateScore(post, followedIdSet, now),
    }))
    .sort(compareForYouCandidates);

  const rankedRows = rankedCandidates.slice(skip, skip + safeLimit + 1);
  const hasMore = rankedRows.length > safeLimit;
  const pageRows = hasMore ? rankedRows.slice(0, safeLimit) : rankedRows;
  const ids = pageRows.map((item) => item.post._id);
  const items = await fetchPostsByOrderedIds(ids);
  const normalizedItems = await attachLikedStateToPosts(items, currentUserId);
  const enrichedItems = normalizedItems.map((item) => attachDifficultyToPostRecipes(item));

  return formatRankedPostPageResponse({
    items: enrichedItems,
    page: safePage,
    limit: safeLimit,
    hasMore,
  });
};

const listLatestPostsWithoutCount = async ({
  activeFilter,
  currentUserId,
  safePage,
  safeLimit,
  skip,
}) => {
  const rows = await Post.find(activeFilter)
    .sort(CREATED_AT_DESC_SORT)
    .skip(skip)
    .limit(safeLimit + 1)
    .populate(POST_POPULATE)
    .lean();

  const hasMore = rows.length > safeLimit;
  const pageRows = hasMore ? rows.slice(0, safeLimit) : rows;
  const normalizedItems = await attachLikedStateToPosts(pageRows, currentUserId);
  const enrichedItems = normalizedItems.map((item) => attachDifficultyToPostRecipes(item));

  return formatRankedPostPageResponse({
    items: enrichedItems,
    page: safePage,
    limit: safeLimit,
    hasMore,
  });
};

const createPostWithOptionalSession = async ({
  authorId,
  content,
  cleanRecipeIds,
  recipeLayout,
  visibility,
  session = null,
}) => {
  if (cleanRecipeIds.length > 0) {
    const recipeQuery = Recipe.find(withNotSoftDeleted({
      _id: { $in: cleanRecipeIds },
      authorId,
    }));
    if (session) recipeQuery.session(session);

    const recipes = await recipeQuery;
    if (recipes.length !== cleanRecipeIds.length) {
      throw new Error('Recipe ownership mismatch');
    }

    await Recipe.updateMany(
      { _id: { $in: cleanRecipeIds } },
      {
        $set: { isPublic: true },
      },
      buildSessionOptions(session)
    );

    await Recipe.updateMany(
      { _id: { $in: cleanRecipeIds }, publishedAt: null },
      { $set: { publishedAt: new Date() } },
      buildSessionOptions(session)
    );
  }

  const postPayload = {
    authorId,
    content,
    recipeIds: cleanRecipeIds,
    recipeLayout,
    visibility,
    tags: typeof content === 'string' ? extractHashtags(content) : [],
    isPublic: visibility === 'public',
  };

  const post = session
    ? (await Post.create([postPayload], buildSessionOptions(session)))[0]
    : await Post.create(postPayload);

  const createdPost = await Post.findById(post._id).populate(POST_POPULATE).lean();
  return attachDifficultyToPostRecipes(createdPost);
};

const createPost = async (
  authorId,
  content,
  recipeIds = [],
  recipeLayout = 'horizontal-grid',
  visibility = 'public'
) => {
  if (!authorId || (!content && (!recipeIds || recipeIds.length === 0))) {
    throw new Error('Missing parameters');
  }

  const cleanRecipeIds = normalizeRecipeIds(recipeIds);
  const normalizedRecipeLayout = normalizeRecipeLayout(recipeLayout);
  const normalizedVisibility = normalizePostVisibility(visibility);

  const session = await mongoose.startSession();
  let hasTransaction = false;

  try {
    session.startTransaction();
    hasTransaction = true;

    const created = await createPostWithOptionalSession({
      authorId,
      content,
      cleanRecipeIds,
      recipeLayout: normalizedRecipeLayout,
      visibility: normalizedVisibility,
      session,
    });
    await session.commitTransaction();
    return created;
  } catch (error) {
    if (hasTransaction) {
      try {
        await session.abortTransaction();
      } catch (_abortError) {
        // Ignore abort error to preserve original error handling.
      }
    }

    if (isTransactionNotSupportedError(error)) {
      return createPostWithOptionalSession({
        authorId,
        content,
        cleanRecipeIds,
        recipeLayout: normalizedRecipeLayout,
        visibility: normalizedVisibility,
        session: null,
      });
    }

    throw error;
  } finally {
    session.endSession();
  }
};

const updatePost = async ({
  postId,
  authorId,
  content,
  recipeIds,
  recipeLayout,
  visibility,
  currentUserId,
}) => {
  if (!postId || !authorId) throw new Error('Missing parameters');

  const post = await Post.findById(postId);
  if (!post || post.isDeleted || post.contentStatus === 'deleted') throw new Error('Post not found');

  if (String(post.authorId) !== String(authorId)) {
    throw new Error('Forbidden');
  }

  const updatePayload = {};

  if (typeof content === 'string') {
    const cleanContent = content.trim();
    if (!cleanContent) {
      updatePayload.content = '';
      updatePayload.tags = [];
    } else {
      updatePayload.content = cleanContent;
      updatePayload.tags = extractHashtags(cleanContent);
    }
  }

  if (Array.isArray(recipeIds)) {
    const cleanRecipeIds = normalizeRecipeIds(recipeIds);

    if (cleanRecipeIds.length > 0) {
      const recipes = await Recipe.find(withNotSoftDeleted({
        _id: { $in: cleanRecipeIds },
        authorId,
      }));
      if (recipes.length !== cleanRecipeIds.length) {
        throw new Error('Recipe ownership mismatch');
      }

      await Recipe.updateMany(
        { _id: { $in: cleanRecipeIds } },
        {
          $set: { isPublic: true },
        }
      );

      await Recipe.updateMany(
        { _id: { $in: cleanRecipeIds }, publishedAt: null },
        { $set: { publishedAt: new Date() } }
      );
    }

    updatePayload.recipeIds = cleanRecipeIds;
  }

  if (recipeLayout !== undefined) {
    updatePayload.recipeLayout = normalizeRecipeLayout(recipeLayout);
  }

  if (visibility !== undefined) {
    const normalizedVisibility = normalizePostVisibility(visibility);
    updatePayload.visibility = normalizedVisibility;
    updatePayload.isPublic = normalizedVisibility === 'public';
  }

  if (Object.keys(updatePayload).length === 0) {
    throw new Error('Missing parameters');
  }

  const updatedPost = await Post.findByIdAndUpdate(
    postId,
    { $set: updatePayload },
    { new: true }
  )
    .populate(POST_POPULATE)
    .lean();

  if (!updatedPost) throw new Error('Post not found');

  const liked = currentUserId
    ? await hasUserLikedTarget({
        targetType: 'post',
        targetId: postId,
        userId: currentUserId,
      })
    : false;

  return attachDifficultyToPostRecipes({
    ...updatedPost,
    liked,
  });
};

const listCreatedAtCursorPosts = async ({ activeFilter, cursor, limit, currentUserId }) => {
  const { cursor: decodedCursor, limit: safeLimit } = normalizeCursorPagination({ cursor, limit });
  const filter = mergeFilters([activeFilter, buildCreatedAtCursorFilter(decodedCursor)]);

  const rows = await Post.find(filter)
    .sort(CREATED_AT_DESC_SORT)
    .limit(safeLimit + 1)
    .populate(POST_POPULATE)
    .lean();

  const pageResult = getCursorPage(rows, safeLimit);
  const normalizedItems = await attachLikedStateToPosts(pageResult.items, currentUserId);
  const enrichedItems = normalizedItems.map((item) => attachDifficultyToPostRecipes(item));

  return formatCursorResponse({
    items: enrichedItems,
    nextCursor: pageResult.nextCursor,
    hasMore: pageResult.hasMore,
  });
};

const listPosts = async ({ owner, author, search, page, limit, cursor, currentUserId, feedType }) => {
  const { page: safePage, limit: safeLimit, skip } = normalizePagePagination({ page, limit });
  const requestedFeedType = normalizeFeedType(feedType);
  const filterParts = [];

  if (owner === 'me') {
    if (!currentUserId) throw new Error('Missing auth');
    filterParts.push({ authorId: currentUserId });
  } else if (author) {
    filterParts.push({ authorId: author });
    if (String(author) !== String(currentUserId || '')) {
      filterParts.push(await buildPostAccessFilter(currentUserId));
    }
  } else {
    filterParts.push(await buildPostAccessFilter(currentUserId));
  }

  const query = String(search || '').trim();
  if (query) {
    filterParts.push({ content: { $regex: escapeRegex(query), $options: 'i' } });
  }

  const scopedToSingleAuthor = owner === 'me' || Boolean(author);
  const effectiveFeedType = scopedToSingleAuthor ? 'latest' : requestedFeedType;

  if (effectiveFeedType === 'following') {
    if (!currentUserId) {
      return cursor !== undefined ? createEmptyPostCursor() : createEmptyPostPage(safePage, safeLimit);
    }

    const followedUserIds = await getFollowedUserIds(currentUserId);
    if (followedUserIds.length === 0) {
      return cursor !== undefined ? createEmptyPostCursor() : createEmptyPostPage(safePage, safeLimit);
    }

    filterParts.push({ authorId: { $in: followedUserIds } });
  }

  const filter = mergeFilters(filterParts);
  const activeFilter = withActiveOrLegacyContentStatus(filter);

  if (effectiveFeedType === 'trending') {
    return listRankedPosts({
      activeFilter,
      currentUserId,
      safePage,
      safeLimit,
      skip,
    });
  }

  if (effectiveFeedType === 'for-you') {
    if (!currentUserId) {
      return listLatestPostsWithoutCount({
        activeFilter,
        currentUserId,
        safePage,
        safeLimit,
        skip,
      });
    }

    const followedUserIds = await getFollowedUserIds(currentUserId);
    return listHybridForYouPosts({
      activeFilter,
      currentUserId,
      followedUserIds,
      safePage,
      safeLimit,
      skip,
    });
  }

  if (cursor !== undefined && effectiveFeedType === 'latest') {
    return listCreatedAtCursorPosts({
      activeFilter,
      cursor,
      limit,
      currentUserId,
    });
  }

  if (cursor !== undefined && effectiveFeedType === 'following') {
    return listCreatedAtCursorPosts({
      activeFilter,
      cursor,
      limit,
      currentUserId,
    });
  }

  const [total, items] = await Promise.all([
    Post.countDocuments(activeFilter),
    Post.find(activeFilter)
      .sort(CREATED_AT_DESC_SORT)
      .skip(skip)
      .limit(safeLimit)
      .populate(POST_POPULATE)
      .lean(),
  ]);

  const normalizedItems = await attachLikedStateToPosts(items, currentUserId);
  const enrichedItems = normalizedItems.map((item) => attachDifficultyToPostRecipes(item));

  return formatPageResponse({
    items: enrichedItems,
    page: safePage,
    limit: safeLimit,
    total,
  });
};

const deletePost = async ({ postId, authorId }) => {
  if (!postId || !authorId) throw new Error('Missing parameters');

  const post = await Post.findById(postId);
  if (!post || post.isDeleted || post.contentStatus === 'deleted') {
    throw new Error('Post not found');
  }

  if (String(post.authorId) !== String(authorId)) {
    throw new Error('Forbidden');
  }

  post.isDeleted = true;
  post.contentStatus = 'deleted';
  post.isPublic = false;
  post.visibility = 'private';
  await post.save();

  return {
    deleted: true,
    mode: 'soft',
    postId,
  };
};

const getPostById = async ({ postId, currentUserId }) => {
  if (!postId) throw new Error('Missing parameters');

  const post = await Post.findById(postId).populate(POST_POPULATE).lean();
  if (!post || post.isDeleted || post.contentStatus === 'deleted') throw new Error('Post not found');

  if (!(await canViewPost(post, currentUserId))) {
    throw new Error('Forbidden');
  }

  const liked = currentUserId
    ? await hasUserLikedTarget({
        targetType: 'post',
        targetId: postId,
        userId: currentUserId,
      })
    : false;

  return attachDifficultyToPostRecipes({
    ...post,
    liked,
  });
};

module.exports = { createPost, updatePost, deletePost, listPosts, getPostById };

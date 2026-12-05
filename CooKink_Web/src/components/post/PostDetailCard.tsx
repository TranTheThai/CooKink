import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import PostActionBar from './PostActionBar';
import PostCaption from './PostCaption';
import PostHeader from './PostHeader';
import PostRecipeCard from './PostRecipeCard';
import type { Post } from './types';
import i18n from '../../i18n';
import { formatTimeAgo } from '../../utils/formatTimeAgo';
import { getRecipeDetailPath } from '../../utils/recipeIdentity';

type PostDetailCardProps = {
  post: Post;
  onComment?: () => void;
  initialRecipeId?: string;
};

const PostDetailCard: React.FC<PostDetailCardProps> = ({ post, onComment, initialRecipeId }) => {
  const navigate = useNavigate();
  const postWithOptionalRecipeFields = post as Post & {
    attachedRecipes?: Post['recipes'];
    recipeIds?: Post['recipes'];
  };
  const recipes = useMemo(() => {
    if (Array.isArray(post.recipes) && post.recipes.length > 0) return post.recipes;
    if (
      Array.isArray(postWithOptionalRecipeFields.attachedRecipes) &&
      postWithOptionalRecipeFields.attachedRecipes.length > 0
    ) {
      return postWithOptionalRecipeFields.attachedRecipes;
    }
    if (
      Array.isArray(postWithOptionalRecipeFields.recipeIds) &&
      postWithOptionalRecipeFields.recipeIds.length > 0
    ) {
      return postWithOptionalRecipeFields.recipeIds;
    }
    return [];
  }, [
    post.recipes,
    postWithOptionalRecipeFields.attachedRecipes,
    postWithOptionalRecipeFields.recipeIds,
  ]);

  const postId = (post.id || '').trim();
  const postTitleSource = (post.content || '').trim();
  const postTitle = postTitleSource
    ? postTitleSource.slice(0, 120)
    : i18n.t('post.detail.defaultPostTitle');

  const openRecipeDetail = (recipe: { id: string; shortId?: string; title?: string; name?: string; href?: string }) => {
    const normalizedRecipeId = (recipe.shortId || recipe.id || '').trim();
    if (!normalizedRecipeId) return;

    const params = new URLSearchParams();
    params.set('from', 'post');
    if (postId) params.set('postId', postId);
    params.set('postTitle', postTitle);

    const recipePath =
      getRecipeDetailPath(
        { _id: recipe.id, shortId: recipe.shortId, title: recipe.title || recipe.name },
        '/recipes',
      ) || `/recipes/${encodeURIComponent(normalizedRecipeId)}`;
    const target = `${recipePath}?${params.toString()}`;
    navigate(target, {
      state: {
        from: 'post',
        postId,
        postTitle,
        fallbackHref: recipe.href || '',
      },
    });
  };

  const displayCreatedAt = post.createdAt ? formatTimeAgo(post.createdAt) : '';

  return (
    <article className="post-detail-card flex min-h-0 flex-col rounded-xl border border-slate-200/70 bg-white/90 p-4 shadow-[0_20px_64px_rgba(99,102,241,0.10)] backdrop-blur dark:border-[#33415f] dark:bg-[#101827]/94 dark:shadow-[0_24px_80px_rgba(0,0,0,0.46)] sm:p-5 lg:p-6">
      <PostHeader
        postId={post.id}
        authorName={post.authorName}
        authorId={post.authorId}
        authorAvatar={post.authorAvatar}
        username={post.username}
        createdAt={displayCreatedAt}
        visibility={post.visibility}
        isPublic={post.isPublic}
        isPremium={post.premium?.isActive}
        variant="detail"
        onEdit={post.onEdit}
        onDelete={post.onDelete}
      />

      <PostCaption
        content={post.content}
        hashtags={post.hashtags}
        clampLines={false}
        variant="detail"
      />

      <div className="relative">
        <PostRecipeCard
          recipes={recipes}
          initialRecipeId={initialRecipeId}
          onOpenRecipe={openRecipeDetail}
        />
      </div>

      <PostActionBar
        likeCount={post.likeCount}
        commentCount={post.commentCount}
        liked={post.liked}
        saved={post.saved}
        onLike={post.onLike}
        onComment={onComment}
        onSave={post.onSave}
        onShare={post.onShare}
        variant="detail"
      />
    </article>
  );
};

export default PostDetailCard;

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import PostActionBar from './PostActionBar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import PostCaption from './PostCaption';
import PostHeader from './PostHeader';
import RecipeAttachmentList from './RecipeAttachmentList';
import type { Post } from './types';
import SaveToCollectionModal, {
  type SaveToCollectionModalResult,
} from '../collection/SaveToCollectionModal';
import { addTargetToCollections, listCollections } from '../../services/collections';
import { resolvePostSavedState, type PostSavedState } from '../../utils/postCollections';

type PostCardProps = {
  post: Post;
};

const PostCard: React.FC<PostCardProps> = ({ post }) => {
  const { t } = useTranslation();
  const { user, token } = useAuth();
  const { success, error: showError, warning } = useToast();
  const [localSaved, setLocalSaved] = useState(Boolean(post.saved));
  const [isSaving, setIsSaving] = useState(false);
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  const [localSavedState, setLocalSavedState] = useState<PostSavedState>({
    savedCollectionId: '',
    hasSavedCollections: Boolean(post.saved),
    isDefaultSaved: Boolean(post.saved),
  });

  const currentUserIds = [user?._id, user?.id, user?.uid]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));
  const authorId = post.authorId?.trim();
  const isCreator = Boolean(authorId && currentUserIds.includes(authorId));
  const effectiveSaved = post.onSave ? post.saved : localSaved;

  useEffect(() => {
    const isSaved = Boolean(post.saved);
    setLocalSaved(isSaved);
    setLocalSavedState((prev) => ({
      ...prev,
      hasSavedCollections: isSaved,
      isDefaultSaved: isSaved,
    }));
  }, [post.saved]);

  const loadPostSavedState = async () => {
    if (!post.id || !token) return null;

    const response = await listCollections(
      { type: 'post', targetType: 'post', targetId: post.id },
      token,
    );
    const nextState = resolvePostSavedState(response);
    setLocalSavedState(nextState);
    setLocalSaved(nextState.hasSavedCollections);
    return nextState;
  };

  const handleSave = async () => {
    if (post.onSave) {
      post.onSave();
      return;
    }

    if (!post.id || isSaving) return;

    if (!token) {
      warning({
        title: t('post.detail.needLoginTitle'),
        message: t('post.detail.needLoginSavePostMessage'),
      });
      return;
    }

    setIsSaving(true);
    try {
      const shouldRefreshSavedState =
        !localSavedState.savedCollectionId &&
        !localSavedState.hasSavedCollections &&
        !localSavedState.isDefaultSaved;
      const currentSavedState = shouldRefreshSavedState
        ? await loadPostSavedState()
        : localSavedState;

      if (currentSavedState?.hasSavedCollections) {
        setIsCollectionModalOpen(true);
        return;
      }

      const nextSavedCollectionId = currentSavedState?.savedCollectionId || '';
      if (!nextSavedCollectionId) {
        throw new Error('Post collection not found');
      }

      const response = await addTargetToCollections(
        {
          targetType: 'post',
          targetId: post.id,
          collectionIds: [nextSavedCollectionId],
        },
        token,
      );

      setLocalSavedState({
        savedCollectionId: nextSavedCollectionId,
        hasSavedCollections: true,
        isDefaultSaved: true,
      });
      setLocalSaved(true);
      success({
        title: t('collections.modal.savedTitle'),
        message: t('collections.modal.savedMessage', {
          target: t('collections.modal.postLabel').toLowerCase(),
        }),
      });
      post.onSavedChange?.({
        postId: post.id,
        saved: Boolean(response.saved),
        collectionIds: [nextSavedCollectionId],
        addedCollectionIds: response.addedCollectionIds || [],
        removedCollectionIds: [],
        saveCreated: Boolean(response.saveCreated),
      });
    } catch (error: any) {
      if (error?.message !== 'Post collection not found') {
        void loadPostSavedState();
      }
      showError({
        title: t('post.detail.savePostFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('post.detail.tryAgain'),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCollectionSavedChange = (result: SaveToCollectionModalResult) => {
    setLocalSaved(result.saved);
    setLocalSavedState((prev) => ({
      ...prev,
      hasSavedCollections: result.saved,
      isDefaultSaved: prev.savedCollectionId
        ? result.collectionIds.includes(prev.savedCollectionId)
        : result.saved,
    }));
    post.onSavedChange?.({ ...result, postId: post.id });
    void loadPostSavedState();
  };

  return (
    <>
      <article className="post-card-shell mx-auto w-full max-w-[1000px] rounded-[15px] border border-slate-100 bg-white p-5 shadow-sm transition-[transform,box-shadow,border-color] duration-300 ease-out hover:border-[#8fa8ff] hover:shadow-[0_0_0_2px_rgba(143,168,255,0.2),0_16px_30px_rgba(108,99,255,0.18)] dark:border-[#556690]/60 dark:bg-[#151f33] dark:shadow-[0_12px_26px_rgba(2,6,23,0.5)] dark:hover:border-[#8aa0d8] dark:hover:shadow-[0_0_0_2px_rgba(138,160,216,0.22),0_18px_34px_rgba(30,64,175,0.28)] md:p-6">
        <PostHeader
          postId={post.id}
          authorName={post.authorName}
          authorId={post.authorId}
          authorAvatar={post.authorAvatar}
          username={post.username}
          createdAt={post.createdAt}
          visibility={post.visibility}
          isPublic={post.isPublic}
          isPremium={post.premium?.isActive}
          postHref={post.postHref}
          onEdit={isCreator && post.onEdit ? post.onEdit : undefined}
          onDelete={isCreator && post.onDelete ? post.onDelete : undefined}
        />

        <PostCaption
          content={post.content}
          hashtags={post.hashtags}
          postHref={post.postHref}
          clampLines={3}
          showHashtags={false}
        />

        <RecipeAttachmentList
          recipes={post.recipes || []}
          postHref={post.postHref}
          recipeLayout={post.recipeLayout}
        />

        <PostActionBar
          likeCount={post.likeCount}
          commentCount={post.commentCount}
          liked={post.liked}
          saved={effectiveSaved}
          commentHref={post.commentHref}
          onLike={post.onLike}
          onComment={post.onComment}
          onSave={handleSave}
          onShare={post.onShare}
          shareHref={post.postHref}
        />
      </article>

      {!post.onSave ? (
        <SaveToCollectionModal
          open={isCollectionModalOpen && Boolean(post.id)}
          onClose={() => setIsCollectionModalOpen(false)}
          targetType="post"
          targetId={post.id}
          onSavedChange={handleCollectionSavedChange}
        />
      ) : null}
    </>
  );
};

export default PostCard;

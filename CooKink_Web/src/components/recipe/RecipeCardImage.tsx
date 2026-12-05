import { Link } from 'react-router-dom';
import { Heart, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { cloudinaryPresets } from '../../utils/cloudinary';
import { dishImageSrc, handleDishImageError } from '../../utils/dishImage';
import SaveToCollectionModal, {
  type SaveToCollectionModalResult,
} from '../collection/SaveToCollectionModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { addTargetToCollections, listCollections } from '../../services/collections';
import { resolveRecipeSavedState, type RecipeSavedState } from '../../utils/recipeCollections';

export type RecipeCardImageProps = {
  recipeId?: string;
  to: string;
  title: string;
  imageUrl: string;
  favorited?: boolean;
  isTogglingFavorite?: boolean;
  onToggleFavorite?: () => void;
  likes?: number;
  authorName?: string;
};

const RecipeCardImage: React.FC<RecipeCardImageProps> = ({
  recipeId: recipeIdProp,
  to,
  title,
  imageUrl,
  favorited = false,
  isTogglingFavorite = false,
  onToggleFavorite,
  likes = 0,
  authorName,
}) => {
  const { t } = useTranslation();
  const { token } = useAuth();
  const { success, warning, error: showErrorToast } = useToast();
  
  const [localFavorited, setLocalFavorited] = useState(favorited);
  const [localLikes, setLocalLikes] = useState(likes);
  const [isLocalFavoriteLoading, setIsLocalFavoriteLoading] = useState(false);
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  const [localSavedState, setLocalSavedState] = useState<RecipeSavedState>({
    favoriteCollectionId: '',
    hasSavedCollections: favorited,
    isFavoriteSaved: favorited,
  });

  const recipeId = recipeIdProp || to.split('?')[0].split('/').filter(Boolean).pop() || '';
  const isUsingInternalFavoriteLogic = !onToggleFavorite;
  const currentFavorited = isUsingInternalFavoriteLogic ? localFavorited : favorited;
  const currentIsTogglingFavorite = isUsingInternalFavoriteLogic
    ? isLocalFavoriteLoading
    : isTogglingFavorite;

  const displayAuthor = (authorName || '').trim() || t('recipe.card.communityAuthor');

  useEffect(() => {
    setLocalFavorited(favorited);
    setLocalSavedState((prev) => ({
      ...prev,
      hasSavedCollections: prev.hasSavedCollections || favorited,
      isFavoriteSaved: favorited,
    }));
  }, [favorited]);

  useEffect(() => {
    setLocalLikes(likes);
  }, [likes]);

  const loadRecipeSavedState = async () => {
    if (!recipeId || !token) return null;

    const response = await listCollections(
      { type: 'recipe', targetType: 'recipe', targetId: recipeId },
      token,
    );
    const nextState = resolveRecipeSavedState(response);
    setLocalSavedState(nextState);
    setLocalFavorited(nextState.hasSavedCollections);
    return nextState;
  };

  const handleInternalFavorite = async () => {
    if (!recipeId) return;
    if (!token) {
      warning({
        title: t('recipe.detail.needLoginTitle'),
        message: t('feed.needLoginFavoriteRecipeMessage'),
      });
      return;
    }
    if (isLocalFavoriteLoading) return;

    setIsLocalFavoriteLoading(true);

    try {
      const shouldRefreshSavedState =
        !localSavedState.favoriteCollectionId &&
        !localSavedState.hasSavedCollections &&
        !localSavedState.isFavoriteSaved;
      const currentSavedState = shouldRefreshSavedState
        ? await loadRecipeSavedState()
        : localSavedState;

      if (currentSavedState?.hasSavedCollections) {
        setIsCollectionModalOpen(true);
        return;
      }

      const nextFavoriteCollectionId = currentSavedState?.favoriteCollectionId || '';
      if (!nextFavoriteCollectionId) {
        throw new Error('Favorite collection not found');
      }

      const response = await addTargetToCollections(
        {
          targetType: 'recipe',
          targetId: recipeId,
          collectionIds: [nextFavoriteCollectionId],
        },
        token,
      );

      setLocalSavedState({
        favoriteCollectionId: nextFavoriteCollectionId,
        hasSavedCollections: true,
        isFavoriteSaved: true,
      });
      setLocalFavorited(true);

      if (response.saveCreated) {
        setLocalLikes((prev) => prev + 1);
      }

      success({
        title: t('recipe.detail.savedTitle'),
        message: t('recipe.detail.savedMessage'),
      });
    } catch (error: any) {
      if (error?.message !== 'Favorite collection not found') {
        void loadRecipeSavedState();
      }
      showErrorToast({
        title: t('feed.favoriteRecipeFailedTitle'),
        message: error?.response?.data?.message || error?.message || t('recipe.detail.tryAgain'),
      });
    } finally {
      setIsLocalFavoriteLoading(false);
    }
  };

  const handleInternalCollectionSavedChange = (result: SaveToCollectionModalResult) => {
    const hadSavedCollections = localSavedState.hasSavedCollections;

    if (result.saveCreated) {
      setLocalLikes((prev) => prev + 1);
    }
    if (!result.saved && hadSavedCollections) {
      setLocalLikes((prev) => Math.max(prev - 1, 0));
    }

    void loadRecipeSavedState();
  };

  const favoriteButtonClassName = [
    'absolute grid place-items-center rounded-full border shadow-[0_8px_18px_rgba(0,0,0,0.16)] backdrop-blur-sm transition disabled:cursor-not-allowed disabled:opacity-70',
    'right-3 top-3 h-9 w-9',
    currentFavorited
      ? 'border-[#fecaca] bg-[#fee2e2]/95 text-[#ef4444] dark:border-red-300/45 dark:bg-[rgba(239,68,68,0.24)] dark:text-[#fda4af]'
      : 'border-white/70 bg-white/90 text-muted hover:text-[#ef4444] dark:border-[#7d8ec0]/55 dark:bg-[rgba(14,23,41,0.9)] dark:text-[#9db0d6] dark:hover:text-[#fda4af]',
  ]
    .filter(Boolean)
    .join(' ');

  const cardClassName = [
    'group relative block overflow-hidden border border-[#ececf5] bg-white shadow-[0_10px_22px_rgba(120,120,160,0.1)] transition duration-200 hover:border-[#8fa8ff] hover:shadow-[0_0_0_2px_rgba(143,168,255,0.22),0_18px_34px_rgba(108,99,255,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fa8ff]/45 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-[#566792]/60 dark:bg-[#151f33] dark:shadow-[0_12px_28px_rgba(2,6,23,0.52)] dark:hover:border-[#8aa0d8] dark:hover:shadow-[0_0_0_2px_rgba(138,160,216,0.24),0_20px_36px_rgba(30,64,175,0.32)] dark:focus-visible:ring-[#8aa0d8]/55 dark:focus-visible:ring-offset-[#0f172a]',
    'aspect-[4/3] w-full rounded-[22px]',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <Link
        to={to}
        className={cardClassName}
      >
        <img
          src={dishImageSrc(imageUrl, cloudinaryPresets.card)}
          alt={title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          loading="lazy"
          onError={handleDishImageError}
        />
        
        {/* Gradient Overlay */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

        {/* Favorite Button */}
        <button
          type="button"
          disabled={currentIsTogglingFavorite}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (onToggleFavorite) {
              onToggleFavorite();
              return;
            }
            void handleInternalFavorite();
          }}
          className={favoriteButtonClassName}
          aria-label={
            currentFavorited ? t('recipe.card.manageSaveAria') : t('recipe.card.favoriteAria')
          }
        >
          {currentIsTogglingFavorite ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Heart size={15} className={currentFavorited ? 'fill-current text-[#ef4444]' : ''} />
          )}
        </button>

        {/* Title and Author */}
        <div className="absolute bottom-3 left-3 right-3 flex flex-col gap-0.5">
          <h3 className="line-clamp-2 text-[16px] font-extrabold leading-tight text-white drop-shadow-sm">
            {title}
          </h3>
          <p className="truncate text-[12px] font-medium text-white/75 drop-shadow-sm">
            {displayAuthor}
          </p>
        </div>
      </Link>

      {isUsingInternalFavoriteLogic ? (
        <SaveToCollectionModal
          open={isCollectionModalOpen && Boolean(recipeId)}
          onClose={() => setIsCollectionModalOpen(false)}
          targetType="recipe"
          targetId={recipeId}
          onSavedChange={handleInternalCollectionSavedChange}
        />
      ) : null}
    </>
  );
};

export default RecipeCardImage;

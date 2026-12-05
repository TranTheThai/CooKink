import { Share, Alert } from 'react-native';
import { RecipeItem, getRecipeUrlId } from '../services/recipes';
import { PostItem } from '../services/posts';

export const shareRecipe = async (recipe: RecipeItem) => {
  try {
    const title = recipe.title || (recipe as any).name || 'Công thức';
    const excerpt = recipe.description ? `\n\n"${recipe.description}"` : '';
    const recipeId = getRecipeUrlId(recipe);
    
    // Use deep link scheme defined in app.json "cookink://"
    const url = `cookink://recipe/${recipeId}`;
    
    await Share.share({
      message: `Xem công thức "${title}" trên CooKink!${excerpt}\n\nMở bằng app: ${url}`,
      title: title,
      url: url, // iOS uses this natively
    });
  } catch (error) {
    console.error('Lỗi khi chia sẻ công thức:', error);
    Alert.alert('Lỗi', 'Không thể chia sẻ lúc này.');
  }
};

export const sharePost = async (post: PostItem) => {
  try {
    const authorName = post.author?.displayName || post.author?.name || 'Thành viên CooKink';
    const textPreview = post.content ? `\n\n"${post.content.slice(0, 100)}${post.content.length > 100 ? '...' : ''}"` : '';
    const postId = post._id || post.id;
    
    const url = `cookink://posts/${postId}`;
    
    await Share.share({
      message: `Xem bài viết của ${authorName} trên CooKink!${textPreview}\n\nMở bằng app: ${url}`,
      title: `Bài viết của ${authorName}`,
      url: url,
    });
  } catch (error) {
    console.error('Lỗi khi chia sẻ bài viết:', error);
    Alert.alert('Lỗi', 'Không thể chia sẻ lúc này.');
  }
};

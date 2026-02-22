import React from 'react';
import { Globe, Lock, Copy, Share2, Bookmark, Star } from 'lucide-react';
import { mockRecipeDetail } from '../MOCK_DATA/recipes';

export default function RecipeDetailPage() {
  // MOCK DATA: Khi nối backend, thay mockRecipeDetail bằng fetch GET /api/recipes/:id
  const recipe = mockRecipeDetail;
  const roundedRating = Math.round(recipe.rating.avg);

  const handleCopy = async () => {
    const ingredientLines = recipe.ingredients
      .map((item) => {
        const name = item.name ? ` ${item.name}` : '';
        return `${item.amount}${name}`.trim();
      })
      .join('\n');

    const stepsLines = recipe.steps
      .map((step, index) => `${index + 1}. ${step.text}`)
      .join('\n');

    const text = `${recipe.title}\n\n${recipe.description}\n\n${recipe.cookTime}\n\nNguyên liệu\n${recipe.servings}\n${ingredientLines}\n\nHướng dẫn cách làm\n${stepsLines}`;

    try {
      await navigator.clipboard.writeText(text);
      alert('Đã copy công thức thành văn bản.');
    } catch (error) {
      alert('Không thể copy. Vui lòng thử lại.');
    }
  };

  return (
    <div className="recipe-detail">
      <div className="recipe-top">
        <div className="recipe-media">
          <img src={recipe.heroImage} alt="Recipe" />
        </div>
        <div className="recipe-info">
          <div className="recipe-title-row">
            <div className="recipe-title">{recipe.title}</div>
            <span className={`visibility-badge ${recipe.isPublic ? 'public' : 'private'}`}>
              {recipe.isPublic ? (
                <>
                  <Globe size={16} /> Public
                </>
              ) : (
                <>
                  <Lock size={16} /> Private
                </>
              )}
            </span>
          </div>
          <div className="muted">{recipe.description}</div>
          <div className="reaction-row">
            {recipe.reactions.map((item) => (
              <span key={item.label} className="reaction">
                {item.label} {item.count}
              </span>
            ))}
          </div>
          <div className="rating-card">
            <div>
              <div className="rating-value">{recipe.rating.avg.toFixed(1)}</div>
              <div className="muted">{recipe.rating.count} đánh giá</div>
            </div>
            <div className="rating-stars">
              {Array.from({ length: 5 }).map((_, index) => (
                <Star
                  key={index}
                  size={18}
                  className={index < roundedRating ? 'star active' : 'star'}
                />
              ))}
            </div>
          </div>
          <div className="author-card">
            <div className="avatar" />
            <div>
              <div className="author-name">{recipe.author.name}</div>
              <div className="muted">
                {recipe.author.handle} · {recipe.author.location}
              </div>
              <div className="author-desc">{recipe.author.note}</div>
            </div>
          </div>
          <div className="action-row">
            <button className="btn">
              <Bookmark size={16} /> Lưu công thức
            </button>
            <button className="btn btn-outline" onClick={handleCopy}>
              <Copy size={16} /> Copy văn bản
            </button>
            <button className="btn btn-outline">
              <Share2 size={16} /> Chia sẻ
            </button>
          </div>
        </div>
      </div>

      <div className="recipe-body">
        <div className="panel">
          <div className="section-header">
            <h2>Nguyên liệu</h2>
            <span className="muted">{recipe.servings}</span>
          </div>
          <ul className="ingredient-list">
            {recipe.ingredients.map((item) => (
              <li key={`${item.amount}-${item.name}`}>
                <strong>{item.amount}</strong> {item.name}
              </li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <div className="section-header">
            <h2>Hướng dẫn cách làm</h2>
            <span className="muted">{recipe.cookTime}</span>
          </div>
          {recipe.steps.map((step, index) => (
            <div key={step.id} className="step-card">
              <div className="step-index">{index + 1}</div>
              <div>{step.text}</div>
            </div>
          ))}
          <div className="step-grid">
            {recipe.gallery.map((img) => (
              <div key={img} className="step-image">
                <img src={img} alt="step" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel rating-panel">
        <div className="section-header">
          <h2>Đánh giá món ăn</h2>
          <span className="muted">Chia sẻ cảm nhận của bạn</span>
        </div>
        <div className="rating-input">
          <span className="muted">Chọn số sao:</span>
          <div className="rating-stars">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} size={18} className="star" />
            ))}
          </div>
        </div>
        <div className="comment-input">
          <input className="input" placeholder="Viết đánh giá của bạn..." />
          <button className="btn">Gửi đánh giá</button>
        </div>
      </div>
    </div>
  );
}

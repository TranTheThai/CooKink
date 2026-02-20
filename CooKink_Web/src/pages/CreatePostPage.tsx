import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { mockRecipesList } from '../MOCK_DATA/recipes';

export default function CreatePostPage() {
  // MOCK DATA: Khi nối backend, thay mockRecipesList bằng GET /api/recipes?owner=me
  const [caption, setCaption] = useState('');
  const [recipeQuery, setRecipeQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([mockRecipesList[0]?.id].filter(Boolean));

  const selectedRecipes = useMemo(
    () => mockRecipesList.filter((item) => selectedIds.includes(item.id)),
    [selectedIds]
  );

  const filteredRecipes = useMemo(() => {
    const q = recipeQuery.trim().toLowerCase();
    if (!q) return mockRecipesList;
    return mockRecipesList.filter((item) => item.title.toLowerCase().includes(q));
  }, [recipeQuery]);

  const toggleRecipe = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="post-create page-wide">
      <div className="create-header">
        <div>
          <h2>Tạo bài đăng</h2>
          <div className="muted">Kể câu chuyện và đính kèm công thức của bạn.</div>
          <div className="create-tabs">
            <Link to="/create" className="create-tab">
              Công thức
            </Link>
            <span className="create-tab active">Bài đăng</span>
          </div>
        </div>
        <div className="action-row">
          <button className="btn">Đăng bài</button>
        </div>
      </div>

      <div className="post-create-grid">
        <div className="post-compose">
          <div className="panel">
            <div className="section-header">
              <h3>Caption</h3>
              <span className="muted">Chia sẻ cảm hứng nấu ăn của bạn</span>
            </div>
            <div className="author-inline">
              <div className="avatar" />
              <div>
                <div className="author-name">Trần Thế Thái</div>
                <div className="muted">Chia sẻ cùng cộng đồng CooKink</div>
              </div>
            </div>
            <textarea
              className="input"
              placeholder="Hôm nay mình nấu..."
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
            />
          </div>

          <div className="panel">
            <div className="section-header">
              <h3>Đính kèm công thức</h3>
              <span className="muted">Chọn món đã tạo để chia sẻ cùng bài đăng</span>
            </div>
            <div className="post-search">
              <span className="muted">🔎</span>
              <input
                placeholder="Tìm trong công thức của bạn..."
                value={recipeQuery}
                onChange={(event) => setRecipeQuery(event.target.value)}
              />
            </div>
            <div className="grid select-grid">
              {filteredRecipes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`select-card ${selectedIds.includes(item.id) ? 'active' : ''}`}
                  onClick={() => toggleRecipe(item.id)}
                >
                  <img src={item.img} alt={item.title} />
                  <div className="select-card-title">{item.title}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="post-sidebar">
          <div className="panel post-sticky">
            <div className="section-header">
              <h3>Đã chọn</h3>
              <span className="muted">{selectedRecipes.length} món</span>
            </div>
            <div className="post-recipes">
              {selectedRecipes.length === 0 ? (
                <div className="muted">Chưa chọn công thức nào</div>
              ) : (
                selectedRecipes.map((item) => (
                  <div key={item.id} className="mini-card removable">
                    <img src={item.img} alt={item.title} />
                    <div className="mini-title">{item.title}</div>
                    <button
                      type="button"
                      className="mini-remove"
                      aria-label="Bỏ chọn"
                      onClick={() => toggleRecipe(item.id)}
                    >
                      ✕
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="panel post-info">
            <h3>Lưu ý khi đăng bài</h3>
            <ul className="list">
              <li>Công thức đính kèm sẽ được lên sóng (public).</li>
              <li>Đảm bảo caption rõ ràng, dễ hiểu.</li>
              <li>Bạn có thể chỉnh sửa bài đăng sau khi đăng.</li>
            </ul>
            <button className="btn btn-block">Đăng bài</button>
          </div>
        </div>
      </div>
    </div>
  );
}

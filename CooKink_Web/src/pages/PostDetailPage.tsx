import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ThumbsUp, ThumbsDown, MessageCircle, Bookmark, Share2 } from 'lucide-react';
import { mockPosts } from '../MOCK_DATA/posts';
import { mockRecipesList } from '../MOCK_DATA/recipes';

const PAGE_SIZE = 3;

export default function PostDetailPage() {
  const { id } = useParams();
  const post = mockPosts.find((item) => item.id === id) || mockPosts[0];
  const [visibleComments, setVisibleComments] = useState(PAGE_SIZE);
  const navigate = useNavigate();
  const location = useLocation();
  const fromState = location.state as
    | { from?: string; scrollY?: number; focusComment?: boolean }
    | undefined;
  const from = fromState?.from;
  const backScrollY = fromState?.scrollY;
  const commentInputRef = useRef<HTMLInputElement>(null);
  const commentSectionRef = useRef<HTMLDivElement>(null);

  const recipesById = useMemo(() => {
    return mockRecipesList.reduce<Record<string, (typeof mockRecipesList)[number]>>((acc, item) => {
      acc[item.id] = item;
      return acc;
    }, {});
  }, []);

  const attached = post.recipeIds.map((rid) => recipesById[rid]).filter(Boolean);
  const comments = post.commentsData || [];
  const canLoadMore = visibleComments < comments.length;
  const focusComment = () => {
    commentSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => commentInputRef.current?.focus(), 250);
  };

  useEffect(() => {
    if (fromState?.focusComment) {
      focusComment();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="post-modal">
      <div className="post-modal-backdrop" />
      <div className="post-modal-card">
        <div className="post-modal-header">
          <div className="post-modal-title">Bài viết của {post.author.name}</div>
          <button
            type="button"
            className="post-modal-close"
            aria-label="Đóng"
            onClick={() =>
              navigate(from || '/?tab=explore', {
                state: typeof backScrollY === 'number' ? { scrollY: backScrollY } : undefined,
                replace: true,
              })
            }
          >
            ✕
          </button>
        </div>
        <div className="post-modal-body">
          <div className="post-card">
        <div className="post-header">
          <div className="avatar" />
          <div>
            <div className="post-author">{post.author.name}</div>
            <div className="muted">
              {post.author.handle} · {post.time}
            </div>
          </div>
        </div>
        <div className="post-caption">{post.caption}</div>

        {attached.length > 0 && (
          <div className="post-recipes">
            {attached.map((item) => (
              <Link key={item.id} to={`/recipe/${item.id}`} className="mini-card clickable">
                <img src={item.img} alt={item.title} />
                <div className="mini-title">{item.title}</div>
              </Link>
            ))}
          </div>
        )}

        <div className="post-actions">
          <button className="icon-btn" type="button">
            <ThumbsUp size={18} /> {post.likes}
          </button>
          <button className="icon-btn" type="button">
            <ThumbsDown size={18} /> {post.dislikes}
          </button>
          <button className="icon-btn" type="button" onClick={focusComment}>
            <MessageCircle size={18} /> {post.comments}
          </button>
          <button className="icon-btn" type="button">
            <Bookmark size={18} /> {post.saves}
          </button>
          <button className="icon-btn" type="button">
            <Share2 size={18} /> {post.shares}
          </button>
        </div>
          </div>

          <div className="panel comment-panel" ref={commentSectionRef}>
            <div className="section-header">
              <h2>Bình luận</h2>
              <span className="muted">{comments.length} bình luận</span>
            </div>
            <div className="comment-input">
              <input
                ref={commentInputRef}
                className="input"
                placeholder="Viết bình luận của bạn..."
              />
              <button className="btn">Gửi</button>
            </div>
            <div className="comment-list">
              {comments.slice(0, visibleComments).map((comment) => (
                <div key={comment.id} className="comment-item">
                  <div className="avatar" />
                  <div>
                    <div className="comment-header">
                      <span className="comment-user">{comment.user}</span>
                      <span className="muted">{comment.time}</span>
                    </div>
                    <div className="comment-text">{comment.text}</div>
                  </div>
                </div>
              ))}
            </div>
            {canLoadMore && (
              <button
                className="btn btn-outline"
                onClick={() => setVisibleComments((prev) => prev + PAGE_SIZE)}
              >
                Tải thêm bình luận
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

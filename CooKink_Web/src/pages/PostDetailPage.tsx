import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  Bookmark,
  Share2,
  ChevronDown,
  MoreHorizontal,
  Smile,
  Image,
  Camera,
  Send,
} from 'lucide-react';
import { mockPosts } from '../MOCK_DATA/posts';
import { mockRecipesList } from '../MOCK_DATA/recipes';
import { cloudinaryPresets, cloudinaryUrl } from '../utils/cloudinary';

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
  }, []);

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center p-6">
      <div className="absolute inset-0 bg-ui-overlay backdrop-blur-sm" />
      <div className="relative flex w-[min(860px,96vw)] max-h-[90vh] flex-col overflow-hidden rounded-[18px] border border-ui-border bg-ui-surface-0 shadow-ui">
        <div className="flex items-center justify-between border-b border-ui-border bg-ui-surface-0 px-5 py-3.5">
          <div className="text-[18px] font-bold text-ui-text">Bài viết của {post.author.name}</div>
          <button
            type="button"
            className="grid h-[34px] w-[34px] place-items-center rounded-full bg-ui-surface-2 font-bold text-ui-text transition hover:bg-ui-surface-3"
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
        <div className="grid gap-0 overflow-y-auto">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-3 bg-ui-surface-0 px-5 pb-4 pt-5 text-ui-text">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full border border-line bg-soft" />
                <div>
                  <div className="text-[16px] font-bold">{post.author.name}</div>
                  <div className="text-ui-muted">
                    {post.author.handle} · {post.time}
                  </div>
                </div>
              </div>
              <div className="text-[16px] leading-[1.5]">{post.caption}</div>

              {attached.length > 0 && (
                <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
                  {attached.map((item) => (
                    <Link key={item.id} to={`/recipe/${item.id}`} className="overflow-hidden rounded-[16px] border border-line bg-soft text-left transition hover:-translate-y-0.5">
                      <img
                        src={cloudinaryUrl(item.img, cloudinaryPresets.card)}
                        alt={item.title}
                        className="h-[120px] w-full object-cover"
                      />
                      <div className="p-3 text-[16px] font-semibold">{item.title}</div>
                    </Link>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button className="inline-flex items-center gap-1.5 rounded-full border border-ui-border bg-ui-surface-0 px-3 py-2 text-[16px] font-semibold text-ui-text transition hover:bg-ui-surface-1" type="button">
                  <ThumbsUp size={18} /> {post.likes}
                </button>
                <button className="inline-flex items-center gap-1.5 rounded-full border border-ui-border bg-ui-surface-0 px-3 py-2 text-[16px] font-semibold text-ui-text transition hover:bg-ui-surface-1" type="button">
                  <ThumbsDown size={18} /> {post.dislikes}
                </button>
                <button className="inline-flex items-center gap-1.5 rounded-full border border-ui-border bg-ui-surface-0 px-3 py-2 text-[16px] font-semibold text-ui-text transition hover:bg-ui-surface-1" type="button" onClick={focusComment}>
                  <MessageCircle size={18} /> {post.comments}
                </button>
                <button className="inline-flex items-center gap-1.5 rounded-full border border-ui-border bg-ui-surface-0 px-3 py-2 text-[16px] font-semibold text-ui-text transition hover:bg-ui-surface-1" type="button">
                  <Bookmark size={18} /> {post.saves}
                </button>
                <button className="inline-flex items-center gap-1.5 rounded-full border border-ui-border bg-ui-surface-0 px-3 py-2 text-[16px] font-semibold text-ui-text transition hover:bg-ui-surface-1" type="button">
                  <Share2 size={18} /> {post.shares}
                </button>
              </div>
            </div>

            <div
              className="grid gap-4 border-t border-ui-border px-5 pt-4"
              ref={commentSectionRef}
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2>Bình luận</h2>
                <span className="text-ui-muted">{comments.length} bình luận</span>
              </div>
              <div className="flex items-center">
                <button type="button" className="inline-flex items-center gap-2 font-semibold text-ui-muted transition hover:text-ui-text">
                  Phù hợp nhất <ChevronDown size={16} />
                </button>
              </div>

              <div className="grid gap-3 pb-2">
                {comments.slice(0, visibleComments).map((comment) => (
                  <div key={comment.id} className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-full border border-ui-border bg-ui-surface-2" />
                    <div className="grid flex-1 gap-2">
                      <div className="inline-grid max-w-[78%] gap-0 rounded-[18px] bg-ui-surface-1 px-3 py-2 text-ui-text">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-[14px] font-bold">{comment.user}</div>
                          <button type="button" className="grid h-7 w-7 place-items-center rounded-full text-ui-icon transition hover:bg-ui-surface-2 hover:text-ui-text" aria-label="Tuỳ chọn">
                            <MoreHorizontal size={16} />
                          </button>
                        </div>
                        <div className="mt-1 text-[14px] leading-[1.3]">{comment.text}</div>
                      </div>
                      <div className="flex gap-3 pl-1.5 text-[12px] text-ui-muted">
                        <span>{comment.time}</span>
                        <button type="button" className="font-semibold text-ui-muted hover:text-ui-text">Thích</button>
                        <button type="button" className="font-semibold text-ui-muted hover:text-ui-text">Trả lời</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {canLoadMore && (
                <button
                  className="w-fit rounded-full border border-ui-border bg-ui-surface-0 px-4 py-2 text-[14px] font-semibold text-ui-text transition hover:bg-ui-surface-1"
                  onClick={() => setVisibleComments((prev) => prev + PAGE_SIZE)}
                >
                  Tải thêm bình luận
                </button>
              )}

              <div className="sticky bottom-0 z-[2] flex items-start gap-3 border-t border-ui-border bg-ui-surface-0 py-3">
                <div className="h-8 w-8 rounded-full border border-ui-border bg-ui-surface-2" />
                <div className="grid flex-1 gap-2 rounded-[18px] border border-ui-border bg-ui-surface-1 px-3 py-2.5">
                  <input
                    ref={commentInputRef}
                    className="w-full bg-transparent text-[16px] text-ui-text outline-none"
                    placeholder="Bình luận dưới tên Trần Thế Thái"
                  />
                  <div className="flex items-center justify-between gap-3 border-t border-ui-border pt-2">
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="grid h-8 w-8 place-items-center rounded-full border border-ui-border bg-ui-surface-2 text-ui-icon transition hover:bg-ui-surface-3 hover:text-ui-text" aria-label="Biểu cảm">
                        <Smile size={16} />
                      </button>
                      <button type="button" className="grid h-8 w-8 place-items-center rounded-full border border-ui-border bg-ui-surface-2 text-ui-icon transition hover:bg-ui-surface-3 hover:text-ui-text" aria-label="Ảnh">
                        <Image size={16} />
                      </button>
                      <button type="button" className="grid h-8 w-8 place-items-center rounded-full border border-ui-border bg-ui-surface-2 text-ui-icon transition hover:bg-ui-surface-3 hover:text-ui-text" aria-label="Máy ảnh">
                        <Camera size={16} />
                      </button>
                      <button type="button" className="rounded-full border border-ui-border bg-ui-surface-2 px-3 text-[12px] font-bold tracking-[0.4px] text-ui-icon transition hover:bg-ui-surface-3 hover:text-ui-text">
                        GIF
                      </button>
                    </div>
                    <button type="button" className="grid h-9 w-9 place-items-center rounded-full bg-ui-action text-white transition hover:-translate-y-0.5 hover:bg-ui-action-hover" aria-label="Gửi">
                      <Send size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

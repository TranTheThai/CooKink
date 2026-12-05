import React, { useEffect, useState } from 'react';
import { Copy, X, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SharePayload, copyShareLink } from '../../utils/share';
import { useToast } from '../../context/ToastContext';

type ShareModalProps = {
  isOpen: boolean;
  onClose: () => void;
  payload: SharePayload | null;
};

const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, payload }) => {
  const { t } = useTranslation();
  const { success } = useToast();
  const [isClosing, setIsClosing] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setIsClosing(false);
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen || !payload || !payload.url) return null;

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
      setIsClosing(false);
    }, 200);
  };

  const handleCopy = async () => {
    const successResult = await copyShareLink(payload.url);
    if (successResult) {
      setIsCopied(true);
      success({
        title: 'Đã sao chép liên kết',
        message: 'Bạn có thể dán liên kết này để chia sẻ',
      });
      setTimeout(() => {
        if (!isClosing) {
          setIsCopied(false);
        }
      }, 2000);
    }
  };

  const title = payload.type === 'post' ? 'Chia sẻ bài viết' : 'Chia sẻ công thức';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm transition-opacity duration-200">
      <div
        className="absolute inset-0"
        onClick={handleClose}
        aria-hidden="true"
      />
      <div
        className={`relative w-full max-w-[520px] rounded-[20px] bg-white dark:bg-[#1a1b23] p-6 shadow-2xl dark:shadow-[0_24px_80px_rgba(0,0,0,0.6)] sm:p-8 sm:pb-9 ${
          isClosing ? 'animate-out fade-out zoom-out-95 duration-200' : 'animate-in fade-in zoom-in-95 duration-200'
        }`}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between mb-7">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{title}</h2>
          <button
            onClick={handleClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-500 transition-colors hover:bg-slate-300 hover:text-slate-900 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20 dark:hover:text-white"
          >
            <X size={22} strokeWidth={2.5} />
          </button>
        </div>

        {/* Preview Card */}
        <div className="group relative overflow-hidden rounded-xl bg-slate-50 border border-slate-100 dark:bg-white/5 dark:border-white/10 mb-8 shadow-sm dark:shadow-inner">
          {payload.coverImage ? (
            <div className="relative aspect-[1.6/1] w-full overflow-hidden bg-slate-100 dark:bg-white/5">
              <img
                src={payload.coverImage}
                alt={payload.title}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              {/* Dark gradient always used to make white text readable */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
              <div className="absolute top-4 left-4 rounded-full bg-black/60 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-white/90 border border-white/10 shadow-sm tracking-wide">
                {payload.type === 'post' ? 'BÀI VIẾT' : 'CÔNG THỨC'}
              </div>
            </div>
          ) : (
            <div className="relative aspect-[1.6/1] w-full overflow-hidden bg-gradient-to-br from-[#8670ff]/10 to-slate-200 dark:from-[#8670ff]/20 dark:to-[#1a1b23] flex items-center justify-center">
              <div className="absolute top-4 left-4 rounded-full bg-white/60 dark:bg-black/40 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-white/90 border border-black/5 dark:border-white/10 tracking-wide">
                {payload.type === 'post' ? 'BÀI VIẾT' : 'CÔNG THỨC'}
              </div>
              <span className="text-[#8670ff]/30 dark:text-[#8670ff]/40 font-bold text-3xl tracking-wider">CooKink</span>
            </div>
          )}
          
          <div className={`${payload.coverImage ? 'absolute bottom-0 left-0 right-0 p-6 pt-12' : 'p-6'}`}>
            <h3 className={`line-clamp-2 text-xl font-bold leading-snug ${payload.coverImage ? 'text-white drop-shadow-md' : 'text-slate-900 dark:text-white'}`}>
              {payload.title}
            </h3>
            {payload.description ? (
              <p className={`mt-2.5 line-clamp-2 text-[14px] leading-relaxed ${payload.coverImage ? 'text-white/80 drop-shadow-sm' : 'text-slate-500 dark:text-white/75'}`}>
                {payload.description}
              </p>
            ) : null}
            {(payload.authorName || payload.createdAt) && (
              <div className={`mt-3.5 flex items-center text-[13px] ${payload.coverImage ? 'text-white/60 drop-shadow-sm' : 'text-slate-400 dark:text-white/50'}`}>
                {payload.authorName && <span className={`font-medium ${payload.coverImage ? 'text-white/90' : 'text-slate-700 dark:text-white/70'}`}>{payload.authorName}</span>}
                {payload.authorName && payload.createdAt && <span className="mx-1.5">•</span>}
                {payload.createdAt && <span>{payload.createdAt}</span>}
              </div>
            )}
          </div>
        </div>

        {/* Link Box */}
        <div className="flex items-center gap-3 rounded-lg bg-slate-100 border border-slate-200/40 dark:bg-black/40 dark:border-white/10 shadow-inner p-2">
          <div className="flex-1 truncate pl-3.5 text-[14px] font-medium text-slate-500 dark:text-white/60 select-all tracking-wide">
            {payload.url}
          </div>
          <button
            onClick={handleCopy}
            className={`flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-[15px] font-bold text-white transition-all active:scale-95 shadow-sm ${
              isCopied 
                ? 'bg-emerald-500 hover:bg-emerald-600' 
                : 'bg-[#8670ff] hover:bg-[#7259f5]'
            }`}
            aria-label="Copy Link"
          >
            {isCopied ? (
              <>
                <Check size={18} strokeWidth={3} />
                <span>Đã chép</span>
              </>
            ) : (
              <>
                <Copy size={18} strokeWidth={2.5} />
                <span>Sao chép</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;

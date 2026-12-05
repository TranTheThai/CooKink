import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getActiveCategories, type CategoryItem } from '../../services/categoryApi';
import categoryPlaceholderImg from '../../assets/categoryPlaceholderImg.png';
import { useTranslation } from 'react-i18next';

export default function CategoryCarousel() {
  const { t } = useTranslation();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchCategories = async () => {
      try {
        const data = await getActiveCategories();
        if (isMounted) {
          setCategories(data);
        }
      } catch (error) {
        console.error('Failed to load categories', error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    fetchCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = scrollRef.current.clientWidth;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  if (loading || categories.length === 0) return null;

  return (
    <div className="relative mt-6 mb-2">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[18px] font-bold text-ink dark:text-white">Danh mục món ngon</h2>
      </div>

      <div className="relative group">
        <button
          onClick={() => handleScroll('left')}
          className="absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white border border-line shadow-md hover:bg-soft transition dark:bg-[#1e293b] dark:border-[#334155] dark:hover:bg-[#334155]"
          aria-label="Previous categories"
        >
          <ChevronLeft size={20} className="text-ink dark:text-white" />
        </button>
        
        <button
          onClick={() => handleScroll('right')}
          className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white border border-line shadow-md hover:bg-soft transition dark:bg-[#1e293b] dark:border-[#334155] dark:hover:bg-[#334155]"
          aria-label="Next categories"
        >
          <ChevronRight size={20} className="text-ink dark:text-white" />
        </button>

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {/* Helper to hide scrollbar on webkit */}
        <style dangerouslySetInnerHTML={{ __html: `
          .hide-scrollbar::-webkit-scrollbar {
            display: none;
          }
        `}} />
        {categories.map((category) => (
          <Link
            key={category._id}
            to={`/search?q=${encodeURIComponent(category.name)}`}
            className="group relative h-[100px] sm:h-[130px] w-[200px] sm:w-[280px] shrink-0 snap-start overflow-hidden rounded-[16px] shadow-sm transition-transform duration-300 hover:-translate-y-1 hover:shadow-md"
          >
            <img
              src={category.imageUrl || categoryPlaceholderImg}
              alt={category.name}
              className="absolute inset-0 h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.src = categoryPlaceholderImg;
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent transition-opacity duration-300 group-hover:opacity-90" />
            <div className="absolute bottom-3 left-3 right-3 text-center sm:text-left">
              <h3 className="line-clamp-2 text-[14px] sm:text-[16px] font-bold leading-tight text-white drop-shadow-md">
                {category.name}
              </h3>
            </div>
          </Link>
        ))}
      </div>
      </div>
    </div>
  );
}

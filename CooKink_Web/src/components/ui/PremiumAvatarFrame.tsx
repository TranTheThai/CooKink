import React from 'react';
import crownCutleryImg from '../../assets/crownPremium.png';

export type PremiumAvatarFrameProps = {
  children: React.ReactNode;
  isPremium?: boolean;
  className?: string;
};

const PremiumAvatarFrame: React.FC<PremiumAvatarFrameProps> = ({
  children,
  isPremium,
  className,
}) => {
  if (!isPremium) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={className}>
      {/* 1. Viền sáng lấp lánh ở dưới cùng */}
      <div
        className="absolute -inset-[1.5px] z-0 rounded-full shadow-[0_0_12px_rgba(199,125,255,0.25)]"
        style={{ background: 'conic-gradient(from 220deg, #8B7CFF, #C77DFF, #FF7AC8, #8B7CFF)' }}
      />

      {/* 2. Nội dung Avatar thật sự (truyền qua children) được đè lên trên lớp viền sáng */}
      {children}

      {/* 3. Vương miện Premium bay ở góc */}
      <div className="absolute -left-[26%] -top-[26%] z-20 aspect-square w-[70%] -rotate-[45deg] drop-shadow-[0_2px_4px_rgba(217,70,239,0.5)] pointer-events-none">
        <img src={crownCutleryImg} alt="Premium" className="h-full w-full object-contain" />
      </div>
    </div>
  );
};

export default PremiumAvatarFrame;

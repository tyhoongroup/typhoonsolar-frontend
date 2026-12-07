import React from 'react';

interface BrandLogoProps {
  accentColor?: string;
  textColor?: string;
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
}) => {
  return (
    <div className={`flex items-center justify-center select-none bg-white/90 px-3 py-1 rounded-full shadow-2xs ${className}`}>
      <img
        src="/images/typhoon-logo.png"
        alt="Typhoon Solar System"
        className="h-7 sm:h-8 w-auto max-w-[140px] sm:max-w-[160px] object-contain"
      />
    </div>
  );
};


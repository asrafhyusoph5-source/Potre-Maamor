import React, { useState } from 'react';
import { NagaSvg, PakoRabongSvg, SarimanokSvg } from './OkirOrnaments';

interface HeritageImageProps {
  src?: string;
  alt: string;
  fallbackTitle: string;
  motif?: 'malong' | 'sarimanok' | 'okir' | 'torogan' | 'attar' | 'kulintang' | 'soap' | 'bundle' | 'naga' | 'pako-rabong' | 'landap-loom' | 'lake-lanao' | 'darangen-scroll';
  className?: string;
  aspectClass?: string;
  priority?: boolean;
}

export const HeritageImage: React.FC<HeritageImageProps> = ({
  src,
  alt,
  fallbackTitle,
  motif = 'okir',
  className = '',
  aspectClass = 'aspect-[4/3]',
  priority = false,
}) => {
  const [failed, setFailed] = useState(false);

  const showSvgOnly = !src || failed;

  return (
    <div
      className={`relative overflow-hidden bg-[#37070D] ${aspectClass} ${className}`}
    >
      {!showSvgOnly ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className="h-full w-full flex flex-col items-center justify-center p-6 text-center velvet-crimson-surface border border-[#D4A437]/30"
          role="img"
          aria-label={alt}
        >
          {motif === 'sarimanok' ? (
            <SarimanokSvg className="w-28 h-28 mb-2" />
          ) : motif === 'naga' ? (
            <NagaSvg className="w-28 h-28 mb-2" />
          ) : (
            <PakoRabongSvg className="w-28 h-28 mb-2" />
          )}
          <span className="font-display text-sm text-[#F2C96B] tracking-wide max-w-[20ch]">
            {fallbackTitle}
          </span>
        </div>
      )}
    </div>
  );
};

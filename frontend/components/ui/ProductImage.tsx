'use client';

import { useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
}

export default function ProductImage({ src, alt }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) return <ProductPlaceholder />;

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className="absolute inset-0 w-full h-full object-contain p-md group-hover:scale-105 transition-transform duration-300"
      onError={() => setFailed(true)}
    />
  );
}

function ProductPlaceholder() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <svg width="64" height="64" viewBox="0 0 64 64" fill="none" className="text-ink-tertiary opacity-30">
        <rect x="16" y="8" width="32" height="48" rx="6" stroke="currentColor" strokeWidth="2" />
        <rect x="22" y="14" width="20" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="32" cy="36" r="8" stroke="currentColor" strokeWidth="1.5" />
        <path d="M28 36a4 4 0 0 1 8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

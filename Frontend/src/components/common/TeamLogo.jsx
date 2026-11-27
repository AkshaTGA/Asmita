import React from 'react';

/**
 * Team crest. Shows the logo only when it is a real image URL; the seed
 * data stores emoji in logo_url, which the design deliberately hides.
 */
export default function TeamLogo({ src, alt = '', className = 'w-12 h-12' }) {
  const isImage = typeof src === 'string' && /^(https?:\/\/|\/|data:image\/)/.test(src.trim());
  if (!isImage) return null;
  return <img src={src} alt={alt} className={`${className} object-contain`} loading="lazy" />;
}

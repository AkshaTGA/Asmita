import React from 'react';

/**
 * The ASMITA torch-runner mark, taken from /images/Asmita_light.png.
 * The PNG is white and also carries an old "ASMITA 2022" wordmark, so it is
 * used as a CSS mask cropped to the runner only, and painted in poster
 * colours (red flame, navy figure) — or cream on dark surfaces.
 */
export default function BrandMark({ tone = 'ink', className = '', title = 'ASMITA' }) {
  return <span role="img" aria-label={title} className={`ax-mark ax-mark--${tone} ${className}`} />;
}

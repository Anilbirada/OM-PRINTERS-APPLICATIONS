import React from 'react';

/**
 * Renders the exact OM PRINTS customer brand logo lockup and mark.
 */
export default function BrandLogo({ variant = 'full', size = 44, height, className = '' }) {
  if (variant === 'mark') {
    return (
      <img
        src="/logo.png"
        alt="OM PRINTS"
        width={size}
        height={size}
        className={className}
        style={{ width: `${size}px`, height: `${size}px`, objectFit: 'contain', display: 'block' }}
      />
    );
  }

  return (
    <img
      src="/logo-brand.png"
      alt="OM PRINTS"
      className={className}
      style={
        height
          ? { height: `${height}px`, width: 'auto', objectFit: 'contain', display: 'block' }
          : { width: 'auto', objectFit: 'contain', display: 'block' }
      }
    />
  );
}

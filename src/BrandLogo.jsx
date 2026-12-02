import React, { useId } from 'react';

/**
 * Crisp geometric vector logo mark & full horizontal lockup for OM PRINTS.
 * Renders cleanly at all DPRs without text wrapping or raster blur.
 */
export default function BrandLogo({ variant = 'full', size = 44, height, className = '' }) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const cyanId = `omCyan-${uid}`;
  const electricId = `omElectric-${uid}`;
  const barId = `omBar-${uid}`;
  const shadowId = `omGlow-${uid}`;

  if (variant === 'mark') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        role="img"
        aria-label="OM PRINTS"
      >
        <defs>
          <linearGradient id={cyanId} x1="6" y1="12" x2="48" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
          <linearGradient id={electricId} x1="16" y1="12" x2="56" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="55%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
          <filter id={shadowId} x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#0f172a" floodOpacity="0.28" />
          </filter>
        </defs>

        {/* Back Cyan-Royal Acrylic Prism */}
        <rect
          x="8"
          y="13"
          width="38"
          height="38"
          rx="11"
          transform="rotate(-11 27 32)"
          fill={`url(#${cyanId})`}
        />

        {/* Front Electric Indigo-Magenta Prism */}
        <rect
          x="18"
          y="13"
          width="38"
          height="38"
          rx="11"
          transform="rotate(8 37 32)"
          fill={`url(#${electricId})`}
          stroke="rgba(255, 255, 255, 0.72)"
          strokeWidth="1.5"
        />

        {/* Subtle Inner Crystal Frame Bevel */}
        <rect
          x="21.5"
          y="16.5"
          width="31"
          height="31"
          rx="8"
          transform="rotate(8 37 32)"
          stroke="rgba(255, 255, 255, 0.28)"
          strokeWidth="1.2"
        />

        {/* Custom Geometric OM Monogram */}
        <g filter={`url(#${shadowId})`}>
          <ellipse
            cx="23.5"
            cy="32"
            rx="6"
            ry="7.5"
            stroke="#ffffff"
            strokeWidth="3.4"
          />
          <path
            d="M34 39.5V24.5L40.8 34.2L47.5 24.5V39.5"
            stroke="#ffffff"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Subtle Crystal Sparkle Glint */}
        <path
          d="M54.5 7.5L55.6 10.4L58.5 11.5L55.6 12.6L54.5 15.5L53.4 12.6L50.5 11.5L53.4 10.4L54.5 7.5Z"
          fill="#22d3ee"
        />
      </svg>
    );
  }

  const targetHeight = height || 44;

  return (
    <svg
      height={targetHeight}
      viewBox="0 0 248 54"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="OM PRINTS"
    >
      <defs>
        <linearGradient id={cyanId} x1="4" y1="9" x2="39" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id={electricId} x1="13" y1="9" x2="47" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="55%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
        <linearGradient id={barId} x1="60" y1="0" x2="242" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06b6d4" />
          <stop offset="48%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
        <filter id={shadowId} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="1.2" stdDeviation="1.2" floodColor="#0f172a" floodOpacity="0.28" />
        </filter>
      </defs>

      {/* Emblem scaled cleanly into 54px height */}
      <g transform="translate(0, 1) scale(0.8125)">
        <rect
          x="8"
          y="13"
          width="38"
          height="38"
          rx="11"
          transform="rotate(-11 27 32)"
          fill={`url(#${cyanId})`}
        />
        <rect
          x="18"
          y="13"
          width="38"
          height="38"
          rx="11"
          transform="rotate(8 37 32)"
          fill={`url(#${electricId})`}
          stroke="rgba(255, 255, 255, 0.72)"
          strokeWidth="1.5"
        />
        <rect
          x="21.5"
          y="16.5"
          width="31"
          height="31"
          rx="8"
          transform="rotate(8 37 32)"
          stroke="rgba(255, 255, 255, 0.28)"
          strokeWidth="1.2"
        />
        <g filter={`url(#${shadowId})`}>
          <ellipse cx="23.5" cy="32" rx="6" ry="7.5" stroke="#ffffff" strokeWidth="3.4" />
          <path
            d="M34 39.5V24.5L40.8 34.2L47.5 24.5V39.5"
            stroke="#ffffff"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <path
          d="M54.5 7.5L55.6 10.4L58.5 11.5L55.6 12.6L54.5 15.5L53.4 12.6L50.5 11.5L53.4 10.4L54.5 7.5Z"
          fill="#22d3ee"
        />
      </g>

      {/* Clean Single-Line Studio Wordmark (no tagline clutter) */}
      <text
        x="60"
        y="33"
        fontFamily="'Plus Jakarta Sans', 'DM Sans', system-ui, -apple-system, sans-serif"
        fontSize="26"
        fontWeight="900"
        letterSpacing="-0.5"
        fill="#0f172a"
      >
        OM
        <tspan fill={`url(#${barId})`} dx="7" letterSpacing="0.8">
          PRINTS
        </tspan>
      </text>

      {/* Signature CMYK-Prism Accent Underline */}
      <rect x="60" y="40" width="148" height="3" rx="1.5" fill={`url(#${barId})`} />
    </svg>
  );
}

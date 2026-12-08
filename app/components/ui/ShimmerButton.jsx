'use client';

import React from 'react';

export default function ShimmerButton({
  children,
  onClick,
  disabled = false,
  className = '',
  variant = 'primary', // 'primary' | 'secondary' | 'success'
  type = 'button',
  ...rest
}) {
  const getGradient = () => {
    if (variant === 'success') return '#0D1C42';
    if (variant === 'secondary') return '#ffffff';
    return '#0D1C42';
  };

  const getTextColor = () => {
    if (variant === 'secondary') return '#0D1C42';
    return '#ffffff';
  };

  const getShadow = () => {
    if (variant === 'secondary') return '0 1px 3px rgba(13, 28, 66, 0.08)';
    return '0 6px 18px rgba(13, 28, 66, 0.24), 0 1px 2px rgba(0, 0, 0, 0.06)';
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      {...rest}
      className={`group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl px-5 py-2.5 font-semibold text-sm transition-all duration-200 hover:brightness-125 hover:shadow-md active:scale-[0.985] disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${className}`}
      style={{
        background: getGradient(),
        color: getTextColor(),
        boxShadow: getShadow(),
        border: variant === 'secondary' ? '1px solid #d6dfec' : '1px solid #0D1C42',
      }}
    >
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </button>
  );
}

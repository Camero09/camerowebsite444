import { useEffect, useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  isAvatar?: boolean;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  isAvatar = false,
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-surface-container-low via-surface-container to-surface-container-high text-on-surface-variant text-center ${
          isAvatar ? 'p-1' : 'p-4'
        } ${className}`}
      >
        <span
          className={`material-symbols-outlined text-primary/70 ${
            isAvatar ? 'text-[22px]' : 'text-[28px] mb-1'
          }`}
          aria-hidden="true"
        >
          {isAvatar ? 'person' : 'photo_camera'}
        </span>
        {!isAvatar && fallbackLabel && (
          <span className="font-body text-body-sm text-on-surface-variant line-clamp-2 max-w-[16ch]">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setHasError(true)}
    />
  );
}

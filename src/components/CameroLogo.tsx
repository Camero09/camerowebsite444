interface CameroLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showDot?: boolean;
}

export function CameroLogoMark({ size = 'md', showDot = true }: CameroLogoProps) {
  const boxClass =
    size === 'sm'
      ? 'w-8 h-8 rounded-md'
      : size === 'lg'
        ? 'w-12 h-12 rounded-lg'
        : 'w-10 h-10 rounded-lg';

  const svgClass = size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-7 h-7' : 'w-6 h-6';

  return (
    <div
      className={`${boxClass} bg-primary flex items-center justify-center shadow-sm shrink-0`}
    >
      <svg className={`${svgClass} text-on-primary`} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="3" y="6" width="22" height="16" rx="5" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="14" cy="14" r="4.5" stroke="currentColor" strokeWidth="2.2" />
        {showDot && <circle cx="20.5" cy="10" r="1.5" fill="currentColor" />}
      </svg>
    </div>
  );
}

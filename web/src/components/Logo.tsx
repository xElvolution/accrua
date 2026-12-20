export function LogoMark({ size = 22, color = "#ffffff", accent = "#d5f518" }: { size?: number; color?: string; accent?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <path
        d="M5.5 23.5L13.5 7.5H18.5L26.5 23.5H21.8L16 11.6L10.2 23.5H5.5Z"
        fill={color}
      />
      <rect x="12.8" y="18.2" width="6.4" height="3.2" rx="1.6" fill={accent} />
      <circle cx="25.2" cy="8.8" r="2.6" fill={accent} />
    </svg>
  );
}

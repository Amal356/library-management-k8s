import React from 'react';

const PATHS = {
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.4v.1" /></>,
  logout: <path d="M14 4H5v16h9M10 12h10m-4-4 4 4-4 4" />,
  back: <path d="M15 5l-7 7 7 7" />,
  next: <path d="m9 5 7 7-7 7" />,
  home: <path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z" />,
  books: <path d="M5 4h4v16H5zM9 7h4v13H9zM14 7.6l3.8-1 3.3 12.5-3.8 1z" />,
  loans: <path d="M6 4h12v16l-6-4-6 4z" />,
  chart: <path d="M5 20V11M12 20V4M19 20v-6" />
};

export default function Icon({ name, size = 20 }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

export function Logo() {
  return (
    <svg width="28" height="24" viewBox="0 0 28 24" aria-hidden="true">
      <rect x="1" y="1" width="6" height="22" fill="#f5c84b" />
      <rect x="9" y="5" width="6" height="18" fill="#fff" />
      <path d="m17 4.4 5.4-1.4 4.6 18-5.4 1.4z" fill="#7fb8a6" />
    </svg>
  );
}

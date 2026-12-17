import type { SVGProps } from 'react';

const paths = {
  volume: (
    <>
      <path d="M11 5.5 6.5 9H3.5v6h3L11 18.5v-13Z" />
      <path d="M15 9.2a4 4 0 0 1 0 5.6M17.8 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  volumeOff: (
    <>
      <path d="M11 5.5 6.5 9H3.5v6h3L11 18.5v-13Z" />
      <path d="m16 9.5 5 5m0-5-5 5" />
    </>
  ),
  external: <path d="M7.5 16.5 16.5 7.5M9 7.5h7.5V15" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m15.8 15.8 4.2 4.2" />
    </>
  ),
  chevron: <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />,
  left: <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />,
  right: <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  arrow: <path d="M19.5 12H5m5.5-5.5L5 12l5.5 5.5" />,
  down: <path d="M12 4.5v15m-5-5 5 5 5-5" />,
  mic: (
    <>
      <rect x="9" y="3.5" width="6" height="10.5" rx="3" />
      <path d="M6 11v1a6 6 0 0 0 12 0v-1M12 18v2.5M9.5 20.5h5" />
    </>
  ),
  menu: <path d="M4.5 7h15M4.5 12h15M4.5 17h15" />,
  close: <path d="m6.5 6.5 11 11m0-11-11 11" />,
  trackNext: <><path d="m6 6 9 6-9 6V6Z" /><path d="M18 6v12" /></>,
  trackPrev: <><path d="m18 6-9 6 9 6V6Z" /><path d="M6 6v12" /></>,
  back15: <><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" /><path d="M4.5 3.5v3.7h3.7" /></>,
  forward15: <><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" /><path d="M19.5 3.5v3.7h-3.7" /></>,
  book: <><path d="M5 4.5h10.5A2.5 2.5 0 0 1 18 7v12.5H7.5A2.5 2.5 0 0 1 5 17V4.5Z" /><path d="M5 17a2.5 2.5 0 0 1 2.5-2.5H18" /><path d="M9 8.5h5" /></>,
  scroll: <><path d="M7 4.5h10a2 2 0 0 1 2 2v1H9" /><path d="M9 7.5v10a2 2 0 0 1-4 0v-2h2" /><path d="M9 17.5a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-1H11" /><path d="M12 11h4M12 14h3" /></>,
  headphones: <><path d="M4.5 15v-3a7.5 7.5 0 0 1 15 0v3" /><rect x="3.5" y="14" width="4" height="6" rx="1.5" /><rect x="16.5" y="14" width="4" height="6" rx="1.5" /></>,
  film: <><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="m10.5 9.5 4 2.5-4 2.5v-5Z" /></>,
  compass: <><circle cx="12" cy="12" r="8.5" /><path d="m14.8 9.2-1.6 4-4 1.6 1.6-4 4-1.6Z" /></>,
  photo: <><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path d="m4 16.5 4.5-4.5 3.5 3.5 2.5-2.5 5.5 5" /><circle cx="15.5" cy="9.5" r="1.5" /></>,
  pause: <path d="M9 6v12m6-12v12" />,
  play: <path d="m8.5 6 9.5 6-9.5 6V6Z" />,
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="m4.5 7 7.5 6 7.5-6" />
    </>
  ),
};

export type IconName = keyof typeof paths;
export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="24"
      height="24"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}

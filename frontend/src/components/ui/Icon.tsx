import type { JSX } from "@solidjs/web";

/** Minimal square-style icon set drawn with basic shapes. Functions, so each use gets fresh nodes. */
const icons = {
  dashboard: () => (
    <>
      <rect x="3" y="3" width="8" height="8" />
      <rect x="13" y="3" width="8" height="5" />
      <rect x="13" y="10" width="8" height="11" />
      <rect x="3" y="13" width="8" height="8" />
    </>
  ),
  projects: () => (
    <>
      <path d="M3 6h7l2 2h9v12H3z" />
    </>
  ),
  customers: () => (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <path d="M16 5.5a3 3 0 0 1 0 5.5M18 14c2 .7 3.5 2.6 3.5 6" />
    </>
  ),
  calculator: () => (
    <>
      <rect x="5" y="2.5" width="14" height="19" />
      <rect x="8" y="5.5" width="8" height="4" />
      <path d="M8.5 13h1M12 13h0.01M15.5 13h0M8.5 17h1M12 17h0M15.5 17h0" stroke-width="2.4" />
    </>
  ),
  materials: () => (
    <>
      <path d="M3 7l9-4 9 4-9 4z" />
      <path d="M3 7v10l9 4 9-4V7M12 11v10" />
    </>
  ),
  frames: () => (
    <>
      <rect x="3" y="3" width="18" height="18" />
      <path d="M12 3v18M3 12h18" />
    </>
  ),
  layouts: () => (
    <>
      <rect x="3" y="3" width="18" height="18" />
      <path d="M3 9h18M12 9v12" />
    </>
  ),
  settings: () => (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
    </>
  ),
  sun: () => (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: () => <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  logout: () => (
    <>
      <path d="M14 4H4v16h10M10 12h11M17 8l4 4-4 4" />
    </>
  ),
  plus: () => <path d="M12 5v14M5 12h14" />,
  search: () => (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21" />
    </>
  ),
  edit: () => <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  trash: () => <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  print: () => (
    <>
      <path d="M7 9V3h10v6M7 17H4v-8h16v8h-3" />
      <rect x="7" y="14" width="10" height="7" />
    </>
  ),
  more: () => <path d="M4 7h16M4 12h16M4 17h16" />,
  back: () => <path d="M15 5l-7 7 7 7" />,
  close: () => <path d="M6 6l12 12M18 6L6 18" />,
  copy: () => (
    <>
      <rect x="8" y="8" width="12" height="12" />
      <path d="M16 8V4H4v12h4" />
    </>
  ),
  up: () => <path d="M6 15l6-6 6 6" />,
  down: () => <path d="M6 9l6 6 6-6" />,
  box: () => <path d="M3 7l9-4 9 4v10l-9 4-9-4z" />,
} satisfies Record<string, () => JSX.Element>;

export type IconName = keyof typeof icons;

export default function Icon(props: { name: IconName; class?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="square"
      stroke-linejoin="miter"
      class={props.class ?? "h-5 w-5"}
      aria-hidden="true"
    >
      {icons[props.name]()}
    </svg>
  );
}

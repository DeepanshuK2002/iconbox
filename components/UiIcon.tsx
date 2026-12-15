/**
 * Iconbox's interface glyphs, drawn in the spirit of SF Symbols: a 24-unit
 * grid, rounded caps and joins, filled shapes where Apple fills them.
 * (SF Symbols themselves are Apple's proprietary assets, so these are our
 * own shapes, not Apple's.)
 */

export type UiIconName =
  | "search"
  | "chevron"
  | "xmark"
  | "xmarkCircleFill"
  | "moon"
  | "sunMax"
  | "resize"
  | "sliders"
  | "checkmark"
  | "copy"
  | "grid";

const GLYPHS: Record<UiIconName, React.ReactNode> = {
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m15.4 15.4 5.1 5.1" />
    </>
  ),
  chevron: <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />,
  xmark: <path d="M6 6l12 12M18 6 6 18" />,
  xmarkCircleFill: (
    <>
      <circle cx="12" cy="12" r="9" fill="currentColor" stroke="none" />
      <path d="m9.3 9.3 5.4 5.4m0-5.4-5.4 5.4" stroke="var(--pageBG)" strokeWidth="1.8" />
    </>
  ),
  moon: <path fill="currentColor" stroke="none" d="M20.6 14.3A8.8 8.8 0 0 1 9.7 3.4 9 9 0 1 0 20.6 14.3Z" />,
  sunMax: (
    <>
      <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" strokeWidth="1.8" />
    </>
  ),
  resize: <path d="M9 15 4 20M4 20v-5M4 20h5M15 9l5-5M20 4v5M20 4h-5" />,
  sliders: (
    <>
      <path d="M3 7h12M19 7h2M3 12h4M11 12h10M3 17h10M17 17h4" strokeWidth="1.8" />
      <circle cx="17" cy="7" r="2" fill="currentColor" stroke="none" />
      <circle cx="9" cy="12" r="2" fill="currentColor" stroke="none" />
      <circle cx="15" cy="17" r="2" fill="currentColor" stroke="none" />
    </>
  ),
  checkmark: <path d="m5 12.5 4.7 4.7L19 5.5" />,
  copy: (
    <>
      <rect x="9" y="9" width="11.5" height="11.5" rx="2.5" />
      <path d="M5.5 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v.5" />
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </>
  ),
};

export default function UiIcon({
  name,
  size = 16,
  className,
  strokeWidth = 2,
}: {
  name: UiIconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {GLYPHS[name]}
    </svg>
  );
}

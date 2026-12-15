export type StyleGlyphId = "outline" | "filled" | "duotone" | "colored" | "plain";

/** The little style previews in the style menus; Duotone is the stacked pair. */
export default function StyleGlyph({ id }: { id: StyleGlyphId }) {
  if (id === "colored") return <span className="style-glyph style-glyph-colored" aria-hidden="true" />;
  return (
    <span className="style-glyph" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24">
        {id === "duotone" ? (
          <>
            <rect x="10" y="10" width="11" height="11" rx="3" fill="currentColor" opacity="0.25" />
            <rect x="3" y="3" width="12.5" height="12.5" rx="3.5" fill="currentColor" />
          </>
        ) : id === "filled" ? (
          <rect x="4" y="4" width="16" height="16" rx="4" fill="currentColor" />
        ) : id === "outline" ? (
          <rect x="4.75" y="4.75" width="14.5" height="14.5" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
        ) : (
          <rect x="4.75" y="4.75" width="14.5" height="14.5" rx="4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2.5 2.5" />
        )}
      </svg>
    </span>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { basePath } from "@/lib/basePath";
import { renderSvg } from "@/lib/svg-colors";
import type { ColorOptions, IconEntry } from "@/lib/types";

// The SVGs are small and immutable; keep them across pages.
const svgCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string>>();

function loadSvg(id: string): Promise<string> {
  const cached = svgCache.get(id);
  if (cached) return Promise.resolve(cached);
  let pending = inFlight.get(id);
  if (!pending) {
    pending = fetch(`${basePath}/icons/${id}.svg`)
      .then(async (res) => {
        const text = await res.text();
        if (svgCache.size > 30000) svgCache.clear();
        svgCache.set(id, text);
        inFlight.delete(id);
        return text;
      })
      .catch((error) => {
        inFlight.delete(id);
        throw error;
      });
    inFlight.set(id, pending);
  }
  return pending;
}

/**
 * One icon in the grid: the real SVG, run through the colour engine, with
 * the mask as a placeholder until it loads.
 */
export default function IconTile({
  icon,
  glyphSize,
  colorOptions,
  unified,
  onOpen,
}: {
  icon: IconEntry;
  glyphSize: number;
  colorOptions: ColorOptions;
  unified: boolean;
  onOpen: () => void;
}) {
  const [svgText, setSvgText] = useState<string | null>(() => svgCache.get(icon.id) ?? null);

  useEffect(() => {
    if (svgText) return;
    let alive = true;
    loadSvg(icon.id)
      .then((text) => {
        if (alive) setSvgText(text);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [icon.id, svgText]);

  const rendered = useMemo(() => (svgText ? renderSvg(svgText, colorOptions) : null), [svgText, colorOptions]);

  return (
    <button className="tile" title={`${icon.set}: ${icon.name}`} data-unified={unified || undefined} onClick={onOpen}>
      {rendered ? (
        <span
          className="tile-svg"
          style={{ "--glyph-size": `${glyphSize}px` } as React.CSSProperties}
          dangerouslySetInnerHTML={{ __html: rendered }}
          aria-hidden="true"
        />
      ) : (
        <span
          className="tile-glyph"
          style={{ "--icon-url": `url("${basePath}/icons/${icon.id}.svg")`, "--glyph-size": `${glyphSize}px` } as React.CSSProperties}
          aria-hidden="true"
        />
      )}
      <span className="tile-name">{icon.name}</span>
    </button>
  );
}

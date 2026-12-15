"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { basePath } from "@/lib/basePath";
import type { IconEntry, IconSet } from "@/lib/types";

const SWATCHES = ["#34c759", "#0a84ff", "#ff453a", "#ff9f0a", "#bf5af2", "#ffffff"];

function toJsx(svg: string): string {
  return svg
    .replace(/<\?xml[^>]*\?>\s*/g, "")
    .replace(/\sxmlns:xlink="[^"]*"/g, "")
    .replace(/\sxlink:href=/g, " href=")
    .replace(/\sclass=/g, " className=")
    .replace(/\s([a-z]+)-([a-z-]+)=/g, (_m, a: string, b: string) => ` ${a}${b.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("")}=`)
    .trim();
}

export default function IconDetail({
  icon,
  set,
  onClose,
  onToast,
}: {
  icon: IconEntry;
  set: IconSet | undefined;
  onClose: () => void;
  onToast: (message: string) => void;
}) {
  const [svg, setSvg] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [size, setSize] = useState(96);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let alive = true;
    setSvg(null);
    fetch(`${basePath}/icons/${icon.id}.svg`)
      .then((res) => res.text())
      .then((text) => {
        if (alive) setSvg(text);
      })
      .catch(() => {
        if (alive) setSvg(null);
      });
    return () => {
      alive = false;
    };
  }, [icon.id]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const jsx = useMemo(() => (svg ? toJsx(svg) : ""), [svg]);

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(label);
    } catch {
      onToast("Could not access the clipboard");
    }
  };

  const download = () => {
    if (!svg) return;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${icon.name}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="scrim" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="detail" role="dialog" aria-modal="true" aria-label={`${icon.name} icon`}>
        <div
          className="detail-preview"
          style={{ "--preview-size": `${size}px`, "--preview-color": color ?? undefined } as React.CSSProperties}
          dangerouslySetInnerHTML={{ __html: svg ?? "" }}
        >
        </div>
        <button ref={closeRef} className="icon-button detail-preview-close" aria-label="Close" onClick={onClose}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <div className="detail-body">
          <div className="detail-head">
            <h2>{icon.name}</h2>
            {set && <span className="tag key">{set.label}</span>}
            {icon.variant && <span className="tag">{icon.variant}</span>}
            {set && <span className="tag">{set.license}</span>}
          </div>
          <div className="detail-meta">
            {set && (
              <a href={set.source} target="_blank" rel="noreferrer">
                {set.source.replace(/^https?:\/\//, "")}
              </a>
            )}
            <span className="text-tertiary">{icon.id}</span>
          </div>

          <div className="control-row">
            <span className="label">Colour</span>
            <div className="swatches">
              <button
                className="swatch"
                data-active={color === null || undefined}
                style={{ background: "var(--systemPrimary)" }}
                title="Default"
                aria-label="Default colour"
                onClick={() => setColor(null)}
              />
              {SWATCHES.map((hex) => (
                <button
                  key={hex}
                  className="swatch"
                  data-active={color === hex || undefined}
                  style={{ background: hex }}
                  aria-label={`Colour ${hex}`}
                  onClick={() => setColor(hex)}
                />
              ))}
              <span className="swatch custom" title="Custom colour">
                <input
                  type="color"
                  aria-label="Custom colour"
                  value={color ?? "#34c759"}
                  onChange={(event) => setColor(event.target.value)}
                />
              </span>
            </div>
          </div>

          <div className="control-row">
            <span className="label">Size</span>
            <input type="range" min={16} max={160} value={size} aria-label="Preview size" onChange={(event) => setSize(Number(event.target.value))} />
            <span className="text-tertiary t-callout" style={{ width: 34, textAlign: "right" }}>
              {size}px
            </span>
          </div>

          <div className="detail-actions">
            <button className="button primary" disabled={!svg} onClick={() => svg && copy(svg, "SVG copied")}>
              Copy SVG
            </button>
            <button className="button" disabled={!svg} onClick={() => jsx && copy(jsx, "JSX copied")}>
              Copy JSX
            </button>
            <button className="button" disabled={!svg} onClick={download}>
              Download
            </button>
          </div>

          <pre className="detail-code">{svg ? svg.trim() : "Loading\u2026"}</pre>
        </div>
      </div>
    </div>
  );
}

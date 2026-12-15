"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { basePath } from "@/lib/basePath";
import type { IconEntry, IconSet } from "@/lib/types";

const SWATCHES = ["#34c759", "#0a84ff", "#ff453a", "#ff9f0a", "#bf5af2", "#ffffff"];

type Hsva = { h: number; s: number; v: number; a: number };

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let rgb: [number, number, number] = [0, 0, 0];
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return [rgb[0] + m, rgb[1] + m, rgb[2] + m].map((value) => Math.round(value * 255)) as [number, number, number];
}

function rgbToHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function hsvaToHex(hsva: Hsva): string {
  return rgbToHex(hsvToRgb(hsva.h, hsva.s, hsva.v));
}

function hsvaToCss(hsva: Hsva): string {
  const [r, g, b] = hsvToRgb(hsva.h, hsva.s, hsva.v);
  return `rgba(${r}, ${g}, ${b}, ${hsva.a})`;
}

function hexToHsva(hex: string): Hsva | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  let value = match[1];
  if (value.length === 3) value = value.split("").map((c) => c + c).join("");
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max, a: 1 };
}

function toJsx(svg: string): string {
  return svg
    .replace(/<\?xml[^>]*\?>\s*/g, "")
    .replace(/\sxmlns:xlink="[^"]*"/g, "")
    .replace(/\sxlink:href=/g, " href=")
    .replace(/\sclass=/g, " className=")
    .replace(/\s([a-z]+)-([a-z-]+)=/g, (_m, a: string, b: string) => ` ${a}${b.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("")}=`)
    .trim();
}

/** The saturation/brightness field with its draggable knob. */
function SvField({ hsva, onChange }: { hsva: Hsva; onChange: (patch: Partial<Hsva>) => void }) {
  const fieldRef = useRef<HTMLDivElement>(null);

  const updateFromPointer = (event: React.PointerEvent) => {
    const rect = fieldRef.current?.getBoundingClientRect();
    if (!rect) return;
    const s = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const v = 1 - Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    onChange({ s, v });
  };

  return (
    <div
      ref={fieldRef}
      className="sv-field"
      style={{ background: `hsl(${hsva.h} 100% 50%)` }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        updateFromPointer(event);
      }}
      onPointerMove={(event) => {
        if (event.buttons === 1) updateFromPointer(event);
      }}
    >
      <div className="sv-white" />
      <div className="sv-black" />
      <div className="sv-knob" style={{ left: `${hsva.s * 100}%`, top: `${(1 - hsva.v) * 100}%`, background: hsvaToHex(hsva) }} />
    </div>
  );
}

/** The Line/Fill colour popover, in the style of Iconaut's picker. */
function ColorPopover({
  duotone,
  line,
  fill,
  onChangeLine,
  onChangeFill,
  onClose,
}: {
  duotone: boolean;
  line: string | null;
  fill: string | null;
  onChangeLine: (css: string | null) => void;
  onChangeFill: (css: string | null) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"line" | "fill">("line");
  const [lineHsva, setLineHsva] = useState<Hsva>(hexToHsva(line ?? "#ffffff") ?? { h: 0, s: 0, v: 1, a: 1 });
  const [fillHsva, setFillHsva] = useState<Hsva>(hexToHsva(fill ?? line ?? "#ffffff") ?? { h: 0, s: 0, v: 1, a: 1 });
  const popRef = useRef<HTMLDivElement>(null);
  const hexInputRef = useRef<HTMLInputElement>(null);

  const active = tab === "fill" ? fillHsva : lineHsva;
  const setActive = (patch: Partial<Hsva>) => {
    if (tab === "fill") {
      const next = { ...fillHsva, ...patch };
      setFillHsva(next);
      onChangeFill(hsvaToCss(next));
    } else {
      const next = { ...lineHsva, ...patch };
      setLineHsva(next);
      onChangeLine(hsvaToCss(next));
    }
  };

  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (!popRef.current?.contains(event.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [onClose]);

  const [r, g, b] = hsvToRgb(active.h, active.s, active.v);
  const hex = hsvaToHex(active);

  return (
    <div className="color-popover" ref={popRef} role="dialog" aria-label="Colour picker">
      {duotone && (
        <div className="color-tabs" role="tablist" aria-label="Icon layer">
          <button role="tab" aria-selected={tab === "line"} onClick={() => setTab("line")}>
            <span className="tab-dot" style={{ background: hsvaToHex(lineHsva) }} />
            Line
          </button>
          <button role="tab" aria-selected={tab === "fill"} onClick={() => setTab("fill")}>
            <span className="tab-dot" style={{ background: hsvaToHex(fillHsva) }} />
            Fill
          </button>
        </div>
      )}

      <SvField hsva={active} onChange={setActive} />

      <input
        className="hue"
        type="range"
        min={0}
        max={360}
        value={active.h}
        aria-label="Hue"
        onChange={(event) => setActive({ h: Number(event.target.value) })}
      />

      <div className="alpha-row">
        <input
          className="alpha"
          type="range"
          min={0}
          max={100}
          value={Math.round(active.a * 100)}
          aria-label="Opacity"
          style={{ background: `linear-gradient(90deg, rgba(${r}, ${g}, ${b}, 0), rgb(${r}, ${g}, ${b}))` }}
          onChange={(event) => setActive({ a: Number(event.target.value) / 100 })}
        />
        <span className="alpha-value">{Math.round(active.a * 100)}%</span>
      </div>

      <div className="hex-row">
        <span className="hex-hash">#</span>
        <input
          ref={hexInputRef}
          className="hex-input"
          value={hex.slice(1).toUpperCase()}
          spellCheck={false}
          aria-label="Hex colour"
          onChange={(event) => {
            const parsed = hexToHsva(event.target.value);
            if (parsed) setActive({ h: parsed.h, s: parsed.s, v: parsed.v });
          }}
        />
        <button
          className="hex-copy"
          aria-label="Copy hex colour"
          onClick={() => navigator.clipboard?.writeText(hex).catch(() => {})}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="12" height="12" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export default function IconDetail({
  icon,
  set,
  peers,
  setsById,
  categories,
  onSelect,
  onClose,
  onToast,
}: {
  icon: IconEntry;
  set: IconSet | undefined;
  /** Every icon with the same name, across all sets and styles. */
  peers: IconEntry[];
  setsById: Map<string, IconSet>;
  /** Human labels of the icon's categories. */
  categories: string[];
  onSelect: (icon: IconEntry) => void;
  onClose: () => void;
  onToast: (message: string) => void;
}) {
  const [svg, setSvg] = useState<string | null>(null);
  const [lineColor, setLineColor] = useState<string | null>(null);
  const [fillColor, setFillColor] = useState<string | null>(null);
  const [size, setSize] = useState(96);
  const [variantsOpen, setVariantsOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const colorRef = useRef<HTMLDivElement>(null);

  // The unified entry: same name, sorted by set then style.
  const sortedPeers = useMemo(
    () =>
      [...peers].sort((a, b) => {
        const setA = setsById.get(a.set)?.label ?? a.set;
        const setB = setsById.get(b.set)?.label ?? b.set;
        return setA.localeCompare(setB) || a.variant.localeCompare(b.variant);
      }),
    [peers, setsById],
  );

  useEffect(() => {
    let alive = true;
    setSvg(null);
    setLineColor(null);
    setFillColor(null);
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
      if (event.key !== "Escape") return;
      if (colorOpen) setColorOpen(false);
      else if (variantsOpen) setVariantsOpen(false);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, variantsOpen, colorOpen]);

  // A click anywhere outside the picker closes it.
  useEffect(() => {
    if (!variantsOpen) return;
    const onDown = (event: PointerEvent) => {
      if (!pickerRef.current?.contains(event.target as Node)) setVariantsOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [variantsOpen]);

  // Two-tone icons get a separate fill layer; everything else is one colour.
  const duotone = useMemo(() => /duotone|two-?tone/i.test(icon.variant) || (svg ? /opacity="0?\.\d+"/.test(svg) : false), [icon.variant, svg]);

  // Inline the SVG with the colour layers as CSS variables.
  const renderedSvg = useMemo(() => {
    if (!svg) return "";
    let out = svg.replace(/stroke="currentColor"/g, 'stroke="var(--icon-line, currentColor)"');
    if (duotone) out = out.replace(/fill="currentColor"/g, 'fill="var(--icon-fill, currentColor)"');
    return out;
  }, [svg, duotone]);

  // For copying/downloading, resolve the variables to concrete colours.
  const materializedSvg = useMemo(() => {
    return renderedSvg
      .replace(/var\(--icon-line, currentColor\)/g, lineColor ?? "currentColor")
      .replace(/var\(--icon-fill, currentColor\)/g, fillColor ?? lineColor ?? "currentColor");
  }, [renderedSvg, lineColor, fillColor]);

  const jsx = useMemo(() => (materializedSvg ? toJsx(materializedSvg) : ""), [materializedSvg]);

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(label);
    } catch {
      onToast("Could not access the clipboard");
    }
  };

  const download = () => {
    if (!materializedSvg) return;
    const url = URL.createObjectURL(new Blob([materializedSvg], { type: "image/svg+xml" }));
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
          style={
            {
              "--preview-size": `${size}px`,
              "--preview-color": lineColor ?? undefined,
              "--icon-line": lineColor ?? undefined,
              "--icon-fill": fillColor ?? lineColor ?? undefined,
            } as React.CSSProperties
          }
          dangerouslySetInnerHTML={{ __html: renderedSvg }}
        />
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
          {categories.length > 0 && (
            <div className="detail-meta detail-categories">
              {categories.map((label) => (
                <span key={label} className="tag">
                  {label}
                </span>
              ))}
            </div>
          )}
          <div className="detail-meta">
            {set && (
              <a href={set.source} target="_blank" rel="noreferrer">
                {set.source.replace(/^https?:\/\//, "")}
              </a>
            )}
            <span className="text-tertiary">{icon.id}</span>
          </div>

          {sortedPeers.length > 1 && (
            <div className="picker-row" ref={pickerRef}>
              <button className="picker" aria-haspopup="listbox" aria-expanded={variantsOpen} onClick={() => setVariantsOpen((open) => !open)}>
                <span className="picker-label">Icon</span>
                <span className="picker-current">
                  {set?.label ?? icon.set}
                  {icon.variant ? ` / ${icon.variant}` : ""}
                </span>
                <span className="picker-count">{sortedPeers.length}</span>
                <svg className="chevron" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              {variantsOpen && (
                <div className="menu" role="listbox" aria-label={`${icon.name} in every set`}>
                  <div className="menu-head">
                    {sortedPeers.length} icons named &ldquo;{icon.name}&rdquo;
                  </div>
                  {sortedPeers.map((peer) => {
                    const peerSet = setsById.get(peer.set);
                    return (
                      <button
                        key={peer.id}
                        className="menu-item"
                        role="option"
                        aria-selected={peer.id === icon.id}
                        onClick={() => {
                          onSelect(peer);
                          setVariantsOpen(false);
                        }}
                      >
                        <span className="menu-item-set">{peerSet?.label ?? peer.set}</span>
                        {peer.variant && <span className="tag">{peer.variant}</span>}
                        <span className="menu-item-license">{peerSet?.license}</span>
                        {peer.id === icon.id && (
                          <svg className="tick-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M4 12l5 5L20 6" />
                          </svg>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="control-row colour-row">
            <span className="label">Colour</span>
            <div className="color-control" ref={colorRef}>
              <div className="swatches">
                <button
                  className="swatch"
                  data-active={(lineColor === null && fillColor === null) || undefined}
                  style={{ background: "var(--systemPrimary)" }}
                  title="Default"
                  aria-label="Default colour"
                  onClick={() => {
                    setLineColor(null);
                    setFillColor(null);
                  }}
                />
                {SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    className="swatch"
                    data-active={lineColor === hex || undefined}
                    style={{ background: hex }}
                    aria-label={`Colour ${hex}`}
                    onClick={() => {
                      setLineColor(hex);
                      setFillColor(null);
                    }}
                  />
                ))}
                <button className="swatch custom" title="Custom colour" aria-label="Custom colour" aria-expanded={colorOpen} onClick={() => setColorOpen((open) => !open)} />
              </div>
              {colorOpen && (
                <ColorPopover
                  duotone={duotone}
                  line={lineColor}
                  fill={fillColor}
                  onChangeLine={setLineColor}
                  onChangeFill={setFillColor}
                  onClose={() => setColorOpen(false)}
                />
              )}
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
            <button className="button primary" disabled={!materializedSvg} onClick={() => materializedSvg && copy(materializedSvg, "SVG copied")}>
              Copy SVG
            </button>
            <button className="button" disabled={!jsx} onClick={() => jsx && copy(jsx, "JSX copied")}>
              Copy JSX
            </button>
            <button className="button" disabled={!materializedSvg} onClick={download}>
              Download
            </button>
          </div>

          <pre className="detail-code">{materializedSvg ? materializedSvg.trim() : "Loading\u2026"}</pre>
        </div>
      </div>
    </div>
  );
}

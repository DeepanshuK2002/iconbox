"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { basePath } from "@/lib/basePath";
import { toJsx } from "@/lib/jsx";
import { analyseSvg, isHexColor, materializeSvg, renderSvg } from "@/lib/svg-colors";
import type { ColorOptions, IconEntry, IconSet } from "@/lib/types";
import UiIcon from "./UiIcon";
import ColorPopover from "./ColorPicker";

const SWATCHES = ["#34c759", "#0a84ff", "#ff453a", "#ff9f0a", "#bf5af2", "#ffffff"];

/** A colour an <input type="color"> can show. */
function toInputColor(color: string): string {
  return isHexColor(color) ? color : "#ffffff";
}

export default function IconDetail({
  icon,
  set,
  peers,
  setsById,
  categories,
  strokeWidth,
  primary,
  secondary,
  secondaryOpacity,
  originalMode,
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
  /** Global stroke-width preference from the command bar. */
  strokeWidth: number | null;
  /** Seed colours from the command bar; edits in this dialog stay local. */
  primary: string | null;
  secondary: string | null;
  secondaryOpacity: number | null;
  originalMode: boolean;
  onSelect: (icon: IconEntry) => void;
  onClose: () => void;
  onToast: (message: string) => void;
}) {
  const [svg, setSvg] = useState<string | null>(null);
  const [size, setSize] = useState(96);
  const [variantsOpen, setVariantsOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  // Which layer the swatch row edits on duotone icons.
  const [colorLayer, setColorLayer] = useState<"line" | "fill">("line");
  // Per-icon multicolour overrides: original colour -> replacement.
  const [paletteOverrides, setPaletteOverrides] = useState<Record<string, string>>({});
  // Isolated dialog colours: seeded once from the toolbar when the dialog
  // opens, then edited only here - a colour picked in this popup never
  // reaches the grid or the other icons.
  const [detailPrimary, setDetailPrimary] = useState(primary);
  const [detailSecondary, setDetailSecondary] = useState(secondary);
  const [detailSecondaryOpacity, setDetailSecondaryOpacity] = useState(secondaryOpacity);
  const [detailOriginal, setDetailOriginal] = useState(originalMode);
  // Stroke is isolated to this dialog too: seeded from the toolbar once,
  // then edited locally so the grid's own setting never moves.
  const [detailStroke, setDetailStroke] = useState(strokeWidth);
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
    setPaletteOverrides({});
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

  // What the document really contains: mono, duotone (two layers or one
  // colour with a faded layer), multicolour, or nothing painted.
  const analysis = useMemo(() => (svg ? analyseSvg(svg) : null), [svg]);
  const kind = analysis?.kind ?? "none";
  // Mono icons whose solid disc swallows the glyph (the Atlassian pattern)
  // get a second, separately labelled colour: Icon for the glyph, Circle
  // for the disc behind it.
  const disc = analysis?.disc ?? false;

  const colorOptions = useMemo<ColorOptions>(
    () => ({
      mode: detailOriginal ? "original" : "auto",
      primary: detailPrimary,
      secondary: detailSecondary,
      secondaryOpacity: detailSecondaryOpacity,
      strokeWidth: detailStroke,
      overrides: paletteOverrides,
    }),
    [detailOriginal, detailPrimary, detailSecondary, detailSecondaryOpacity, detailStroke, paletteOverrides],
  );

  // The same engine the grid uses, so preview and grid always agree.
  const renderedSvg = useMemo(() => (svg ? renderSvg(svg, colorOptions) : ""), [svg, colorOptions]);

  const exportSvg = useMemo(() => {
    if (!renderedSvg) return "";
    // currentColor has no meaning outside the page for raster exports, but a
    // plain SVG export can keep it; PNG resolves it to the theme colour.
    return renderedSvg;
  }, [renderedSvg]);

  const jsx = useMemo(() => (exportSvg ? toJsx(exportSvg) : ""), [exportSvg]);

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(label);
    } catch {
      onToast("Could not access the clipboard");
    }
  };

  const download = () => {
    if (!exportSvg) return;
    const url = URL.createObjectURL(new Blob([exportSvg], { type: "image/svg+xml" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${icon.name}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadPng = () => {
    if (!renderedSvg) return;
    const themeColor = getComputedStyle(document.documentElement).getPropertyValue("--systemPrimary").trim() || "#000000";
    let svgText = materializeSvg(renderedSvg, detailPrimary ?? themeColor);
    const box = /viewBox="([\d.\s-]+)"/.exec(svgText)?.[1]?.trim().split(/\s+/).map(Number);
    const ratio = box && box.length === 4 && box[2] > 0 ? box[3] / box[2] : 1;
    const width = 512;
    const height = Math.max(1, Math.round(width * ratio));
    svgText = svgText.replace(/<svg\b/, `<svg width="${width}" height="${height}"`);
    const url = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (context) {
        context.drawImage(image, 0, 0, width, height);
        canvas.toBlob((blob) => {
          if (!blob) return;
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = `${icon.name}.png`;
          link.click();
          URL.revokeObjectURL(link.href);
        }, "image/png");
      }
      URL.revokeObjectURL(url);
    };
    image.src = url;
  };

  return (
    <div className="scrim" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="detail" role="dialog" aria-modal="true" aria-label={`${icon.name} icon`}>
        <div
          className="detail-preview"
          style={
            {
              "--preview-size": `${size}px`,
              "--preview-color": detailPrimary ?? undefined,
            } as React.CSSProperties
          }
          dangerouslySetInnerHTML={{ __html: renderedSvg }}
        />
        <button ref={closeRef} className="icon-button detail-preview-close" aria-label="Close" onClick={onClose}>
          <UiIcon name="xmark" size={15} strokeWidth={2.2} />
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
                <UiIcon name="chevron" size={11} className="chevron" strokeWidth={2.6} />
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
                        {peer.id === icon.id && <UiIcon name="checkmark" size={12} className="tick-icon" strokeWidth={3.2} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {kind !== "none" && (
            <div className="control-row colour-row">
              <span className="label">Colour</span>
              <div className="color-control" ref={colorRef}>
                {kind === "duotone" && (
                  <div className="color-wells layer-wells" role="tablist" aria-label="Icon layer">
                    <button
                      role="tab"
                      className="color-well"
                      aria-selected={colorLayer === "line"}
                      onClick={() => setColorLayer("line")}
                    >
                      <span className="color-well-swatch" style={{ background: detailPrimary ?? "var(--systemPrimary)" }} />
                      Border
                    </button>
                    <button
                      role="tab"
                      className="color-well"
                      aria-selected={colorLayer === "fill"}
                      onClick={() => setColorLayer("fill")}
                    >
                      <span
                        className="color-well-swatch"
                        style={{ background: detailSecondary ?? "color-mix(in srgb, var(--systemPrimary) 20%, transparent)" }}
                      />
                      Fill
                    </button>
                  </div>
                )}
                <div className="swatches">
                  {SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      className="swatch"
                      data-active={(kind === "duotone" && colorLayer === "fill" ? detailSecondary : detailPrimary) === hex || undefined}
                      style={{ background: hex }}
                      aria-label={`Colour ${hex}`}
                      onClick={() => {
                        if (kind === "duotone") {
                          if (colorLayer === "fill") setDetailSecondary(hex);
                          else setDetailPrimary(hex);
                        } else {
                          setDetailPrimary(hex);
                          setDetailSecondary(null);
                        }
                      }}
                    />
                  ))}
                  <button className="swatch custom" title="Custom colour" aria-label="Custom colour" aria-expanded={colorOpen} onClick={() => setColorOpen((open) => !open)} />
                </div>
                {colorOpen && (
                  <ColorPopover
                    initialTab={colorLayer}
                    duotone={kind !== "mono" || disc}
                    labels={disc ? { primary: "Icon", secondary: "Circle" } : undefined}
                    line={detailPrimary}
                    fill={detailSecondary}
                    onChangeLine={setDetailPrimary}
                    onChangeFill={setDetailSecondary}
                    secondaryOpacity={detailSecondaryOpacity}
                    secondaryDefault={disc ? 0.4 : undefined}
                    onSecondaryOpacity={setDetailSecondaryOpacity}
                    onSwap={() => {
                      setDetailPrimary(detailSecondary);
                      setDetailSecondary(detailPrimary);
                    }}
                    original={detailOriginal}
                    onToggleOriginal={() => setDetailOriginal((value) => !value)}
                    onClose={() => setColorOpen(false)}
                  />
                )}
              </div>
            </div>
          )}

          {analysis && analysis.kind === "multicolor" && (
            <div className="control-row">
              <span className="label">Colors</span>
              <div className="swatches">
                {analysis.palette.map(({ color }) => (
                  <label
                    key={color}
                    className="swatch custom-color"
                    style={{ background: paletteOverrides[color] ?? color }}
                    title={`${color}${paletteOverrides[color] ? ` -> ${paletteOverrides[color]}` : ""}`}
                  >
                    <input
                      type="color"
                      value={toInputColor(paletteOverrides[color] ?? color)}
                      aria-label={`Colour ${color}`}
                      onChange={(event) =>
                        setPaletteOverrides((current) => ({ ...current, [color]: event.target.value }))
                      }
                    />
                  </label>
                ))}
                {Object.keys(paletteOverrides).length > 0 && (
                  <button className="button" onClick={() => setPaletteOverrides({})}>
                    Reset
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="control-row">
            <span className="label">Stroke</span>
            <input
              type="range"
              min={1}
              max={5}
              step={0.5}
              value={detailStroke ?? 2}
              aria-label="Stroke width"
              onChange={(event) => setDetailStroke(Number(event.target.value))}
            />
            <span className="text-tertiary t-callout" style={{ width: 34, textAlign: "right" }}>
              {detailStroke === null ? "Auto" : `${detailStroke}px`}
            </span>
          </div>

          <div className="control-row">
            <span className="label">Size</span>
            <input type="range" min={16} max={160} value={size} aria-label="Preview size" onChange={(event) => setSize(Number(event.target.value))} />
            <span className="text-tertiary t-callout" style={{ width: 34, textAlign: "right" }}>
              {size}px
            </span>
          </div>

          <div className="detail-actions">
            <button className="button primary" disabled={!exportSvg} onClick={() => exportSvg && copy(exportSvg, "SVG copied")}>
              Copy SVG
            </button>
            <button className="button" disabled={!jsx} onClick={() => jsx && copy(jsx, "JSX copied")}>
              Copy JSX
            </button>
            <button className="button" disabled={!exportSvg} onClick={download}>
              Download SVG
            </button>
            <button className="button" disabled={!renderedSvg} onClick={downloadPng}>
              Download PNG
            </button>
          </div>

          <pre className="detail-code">{exportSvg ? exportSvg.trim() : "Loading\u2026"}</pre>
        </div>
      </div>
    </div>
  );
}

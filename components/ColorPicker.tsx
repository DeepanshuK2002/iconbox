"use client";

import { useEffect, useRef, useState } from "react";

export type Hsva = { h: number; s: number; v: number; a: number };

export function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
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

export function rgbToHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

export function hsvaToHex(hsva: Hsva): string {
  return rgbToHex(hsvToRgb(hsva.h, hsva.s, hsva.v));
}

export function hsvaToCss(hsva: Hsva): string {
  const [r, g, b] = hsvToRgb(hsva.h, hsva.s, hsva.v);
  return `rgba(${r}, ${g}, ${b}, ${hsva.a})`;
}

/** Same colour at a different opacity, for derived layers (the 25% fill). */
export function withAlpha(color: string, alpha: number): string {
  const rgba = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(color);
  if (rgba) return `rgba(${rgba[1]}, ${rgba[2]}, ${rgba[3]}, ${alpha})`;
  const hex = /^#([0-9a-f]{6})$/i.exec(color);
  if (hex) {
    const r = parseInt(hex[1].slice(0, 2), 16);
    const g = parseInt(hex[1].slice(2, 4), 16);
    const b = parseInt(hex[1].slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;
}

/** Parse hex or rgb()/rgba() into the picker's HSVA model. */
export function parseColor(value: string | null): Hsva | null {
  if (!value) return null;
  const rgba = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?\)/i.exec(value);
  if (rgba) {
    const hex = `#${[rgba[1], rgba[2], rgba[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("")}`;
    const hsva = hexToHsva(hex);
    return hsva ? { ...hsva, a: rgba[4] !== undefined ? Number(rgba[4]) : 1 } : null;
  }
  return hexToHsva(value);
}

export function hexToHsva(hex: string): Hsva | null {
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

/** The colour popover used by the command bar and the icon detail dialog. */
export default function ColorPopover({
  duotone = false,
  labels,
  initialTab = "line",
  line,
  fill,
  onChangeLine,
  onChangeFill,
  secondaryOpacity,
  secondaryDefault = 0.25,
  onSecondaryOpacity,
  onSwap,
  original,
  onToggleOriginal,
  onClose,
}: {
  /** Two-tone icons get Border/Fill wells. */
  duotone?: boolean;
  /** Tab names; background-disc icons say Icon/Circle instead. */
  labels?: { primary: string; secondary: string };
  /** Which layer opens first. */
  initialTab?: "line" | "fill";
  line: string | null;
  fill: string | null;
  onChangeLine: (css: string | null) => void;
  onChangeFill: (css: string | null) => void;
  /** Opacity for the secondary layer (null = as authored). */
  secondaryOpacity?: number | null;
  /** What the opacity slider shows before the user touches it. */
  secondaryDefault?: number;
  onSecondaryOpacity?: (value: number | null) => void;
  onSwap?: () => void;
  original?: boolean;
  onToggleOriginal?: () => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"line" | "fill">(initialTab);
  const [lineHsva, setLineHsva] = useState<Hsva>(parseColor(line) ?? { h: 0, s: 0, v: 1, a: 1 });
  const [fillHsva, setFillHsva] = useState<Hsva>(parseColor(fill) ?? parseColor(line) ?? { h: 0, s: 0, v: 1, a: 1 });
  const popRef = useRef<HTMLDivElement>(null);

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
      <div className="color-title">Color</div>
      {duotone && (
        <div className="color-wells" role="tablist" aria-label="Icon layer">
          <button role="tab" className="color-well" aria-selected={tab === "line"} onClick={() => setTab("line")}>
            <span className="color-well-swatch" style={{ background: hsvaToCss(lineHsva) }} />
            {labels?.primary ?? "Border"}
          </button>
          <button role="tab" className="color-well" aria-selected={tab === "fill"} onClick={() => setTab("fill")}>
            <span className="color-well-swatch" style={{ background: hsvaToCss(fillHsva) }} />
            {labels?.secondary ?? "Fill"}
          </button>
        </div>
      )}

      <SvField hsva={active} onChange={setActive} />

      <input className="hue" type="range" min={0} max={360} value={active.h} aria-label="Hue" onChange={(event) => setActive({ h: Number(event.target.value) })} />

      <div className="alpha-row">
        <input
          className="alpha"
          type="range"
          min={0}
          max={100}
          value={Math.round(active.a * 100)}
          aria-label="Opacity"
          style={{
            background: `repeating-conic-gradient(rgb(128 128 128 / 0.35) 0% 25%, transparent 0% 50%) 0 0 / 10px 10px, linear-gradient(90deg, rgba(${r}, ${g}, ${b}, 0), rgb(${r}, ${g}, ${b}))`,
          }}
          onChange={(event) => setActive({ a: Number(event.target.value) / 100 })}
        />
        <span className="alpha-value">{Math.round(active.a * 100)}%</span>
      </div>

      <div className="hex-row">
        <span className="hex-hash">#</span>
        <input
          className="hex-input"
          value={hex.slice(1).toUpperCase()}
          spellCheck={false}
          aria-label="Hex colour"
          onChange={(event) => {
            const parsed = hexToHsva(event.target.value);
            if (parsed) setActive({ h: parsed.h, s: parsed.s, v: parsed.v });
          }}
        />
        <button className="hex-copy" aria-label="Copy hex colour" onClick={() => navigator.clipboard?.writeText(hex).catch(() => {})}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="11.5" height="11.5" rx="2.5" />
            <path d="M5.5 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v.5" />
          </svg>
        </button>
      </div>

      {duotone && onSecondaryOpacity && (
        <div className="alpha-row">
          <span className="control-mini-label">{labels ? `${labels.secondary} opacity` : "2nd opacity"}</span>
          <input
            className="alpha"
            type="range"
            min={0}
            max={100}
            value={Math.round((secondaryOpacity ?? secondaryDefault) * 100)}
            aria-label="Secondary layer opacity"
            onChange={(event) => onSecondaryOpacity(Number(event.target.value) / 100)}
          />
          <span className="alpha-value">{Math.round((secondaryOpacity ?? secondaryDefault) * 100)}%</span>
        </div>
      )}

      {(onSwap || onToggleOriginal) && (
        <div className="popover-actions">
          {onSwap && (
            <button className="button" onClick={onSwap}>
              Swap colours
            </button>
          )}
          {onToggleOriginal && (
            <label className="toggle-row">
              <input type="checkbox" checked={Boolean(original)} onChange={onToggleOriginal} />
              Original colours
            </label>
          )}
        </div>
      )}
    </div>
  );
}

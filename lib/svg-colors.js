/**
 * Iconbox's SVG colour engine.
 *
 * Icons come from dozens of libraries, and every one encodes colour
 * differently: presentation attributes, inline styles, <style> classes,
 * colours inherited from a <g>, currentColor, hex/rgb/named values,
 * fill-opacity layers. This module parses the SVG properly, resolves what
 * each painted element actually paints, classifies the icon (mono, duotone,
 * multicolour) and rewrites only the colour-bearing attributes.
 *
 * Plain JS on purpose: the site imports it and scripts/test-svg-colors.mjs
 * exercises it in Node.
 */

const NAMED_COLORS = {
  black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff',
  gray: '#808080', grey: '#808080', silver: '#c0c0c0', yellow: '#ffff00', orange: '#ffa500',
  purple: '#800080', pink: '#ffc0cb', brown: '#a52a2a', cyan: '#00ffff', aqua: '#00ffff',
  magenta: '#ff00ff', fuchsia: '#ff00ff', lime: '#00ff00', navy: '#000080', teal: '#008080',
  olive: '#808000', maroon: '#800000', gold: '#ffd700', coral: '#ff7f50', salmon: '#fa8072',
  crimson: '#dc143c', indigo: '#4b0082', violet: '#ee82ee', tan: '#d2b48c', beige: '#f5f5dc',
};

const SHAPE_TAGS = new Set(['path', 'circle', 'rect', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'use', 'image']);

/** Lowercase, expand hex, convert rgb()/named colours to hex. Unknown stays as-is. */
export function normalizeColor(value) {
  if (value === null || value === undefined) return null;
  const v = String(value).trim().toLowerCase();
  if (!v) return null;
  if (v === 'none' || v === 'transparent') return null;
  if (v.startsWith('url(')) return v;
  if (v === 'currentcolor') return 'currentColor';
  if (NAMED_COLORS[v]) return NAMED_COLORS[v];

  const hex = /^#([0-9a-f]{3,8})$/.exec(v);
  if (hex) {
    const h = hex[1];
    if (h.length === 3) return `#${h.split('').map((c) => c + c).join('')}`;
    if (h.length === 4) return `#${h.slice(0, 3).split('').map((c) => c + c).join('')}`;
    return `#${h}`;
  }

  const rgb = /^rgba?\(([^)]+)\)$/.exec(v);
  if (rgb) {
    const parts = rgb[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    const [r, g, b] = parts;
    if ([r, g, b].every((n) => Number.isFinite(n))) {
      const toHex = (n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }
  }

  return v;
}

export function isHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

function parseStyle(style) {
  const out = {};
  for (const part of String(style ?? '').split(';')) {
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    const key = part.slice(0, colon).trim().toLowerCase();
    const value = part.slice(colon + 1).trim();
    if (key) out[key] = value;
  }
  return out;
}

function parseAttrs(raw) {
  const attrs = {};
  const re = /([a-zA-Z_:][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
  let match;
  while ((match = re.exec(raw))) attrs[match[1]] = match[3] ?? match[4];
  return attrs;
}

/**
 * Split the SVG into tokens, keeping every raw string so untouched parts are
 * written back byte-for-byte.
 */
function tokenize(svg) {
  const tokens = [];
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<![^>]*>|<(\/?)([a-zA-Z][\w:.-]*)((?:"[^"]*"|'[^']*'|[^"'>])*?)(\/?)>/g;
  let last = 0;
  let match;
  while ((match = re.exec(svg))) {
    if (match.index > last) tokens.push({ type: 'text', raw: svg.slice(last, match.index) });
    if (match[2]) {
      tokens.push({
        type: match[1] ? 'close' : 'open',
        name: match[2],
        attrsRaw: match[3] ?? '',
        selfClose: match[4] === '/',
        raw: match[0],
      });
    } else {
      tokens.push({ type: 'other', raw: match[0] });
    }
    last = re.lastIndex;
  }
  if (last < svg.length) tokens.push({ type: 'text', raw: svg.slice(last) });
  return tokens;
}

function parseCssRules(cssText) {
  const rules = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let match;
  while ((match = re.exec(cssText))) {
    const decls = parseStyle(match[2]);
    for (const selector of match[1].split(',').map((s) => s.trim()).filter(Boolean)) {
      rules.push({ selector, decls });
    }
  }
  return rules;
}

function matchesSelector(node, selector) {
  const parts = selector.split(/(?=[.#])/).filter(Boolean);
  if (parts.length === 0) return false;
  for (const part of parts) {
    if (part.startsWith('.')) {
      if (!` ${node.cls} `.includes(` ${part.slice(1)} `)) return false;
    } else if (part.startsWith('#')) {
      if (node.id !== part.slice(1)) return false;
    } else if (part !== '*') {
      if (node.tag !== part.toLowerCase()) return false;
    }
  }
  return true;
}

/**
 * Parse and annotate every element: parent chain, own declarations and the
 * effective paint for shape elements.
 */
function collect(svg) {
  const tokens = tokenize(svg);
  const root = { tag: '#root', attrs: {}, style: {}, parent: null, cls: '', id: '', children: [] };
  const elements = [];
  let current = root;
  const styleTexts = [];

  tokens.forEach((token, index) => {
    if (token.type === 'open') {
      const attrs = parseAttrs(token.attrsRaw);
      const tag = token.name.toLowerCase();
      const node = {
        tag,
        attrs,
        style: parseStyle(attrs.style),
        parent: current,
        cls: attrs.class ?? '',
        id: attrs.id ?? '',
        children: [],
        tokenIndex: index,
        selfClose: token.selfClose,
        // Mask and clip geometry is not painted: its colours encode
        // luminance/coverage, so they must never be recoloured.
        masked: Boolean(current.masked) || tag === 'mask' || tag === 'clippath',
      };
      current.children.push(node);
      elements.push(node);
      if (!token.selfClose) current = node;
    } else if (token.type === 'close') {
      if (current.parent) current = current.parent;
    } else if (current.tag === 'style' && (token.type === 'text' || token.type === 'other')) {
      // CSS may arrive as plain text or wrapped in <![CDATA[ ... ]]>.
      const raw = token.raw.startsWith('<![CDATA[') ? token.raw.slice(9, -3) : token.raw;
      styleTexts.push(raw);
    }
  });

  const cssRules = parseCssRules(styleTexts.join('\n'));

  const chainOf = (node) => {
    const chain = [];
    for (let n = node; n && n.tag !== '#root'; n = n.parent) chain.unshift(n);
    return chain;
  };

  const computed = new Map();
  for (const node of elements) {
    const state = { fill: '#000000', stroke: 'none', color: '#000000', opacity: 1, fillOpacity: 1, strokeOpacity: 1, display: 'inline', visibility: 'visible' };
    let inherited = { fill: '#000000', stroke: 'none', color: '#000000', fillOpacity: 1, strokeOpacity: 1 };
    let opacity = 1;
    for (const link of chainOf(node)) {
      const css = {};
      for (const rule of cssRules) if (matchesSelector(link, rule.selector)) Object.assign(css, rule.decls);
      const merged = { ...link.attrs, ...css, ...link.style };
      for (const key of ['fill', 'stroke', 'color', 'fill-opacity', 'stroke-opacity']) {
        if (merged[key] !== undefined) inherited[key] = merged[key];
      }
      if (merged.opacity !== undefined && Number.isFinite(Number(merged.opacity))) opacity *= Number(merged.opacity);
      if (merged.display === 'none') state.display = 'none';
      if (merged.visibility === 'hidden') state.visibility = 'hidden';
    }
    const fill = normalizeColor(inherited.fill);
    const stroke = normalizeColor(inherited.stroke);
    const color = normalizeColor(inherited.color) ?? '#000000';
    const fillOpacity = Number(inherited['fill-opacity'] ?? 1) * opacity;
    const strokeOpacity = Number(inherited['stroke-opacity'] ?? 1) * opacity;
    const resolve = (value) => (value === 'currentColor' ? color : value);
    computed.set(node, {
      fill: resolve(fill),
      stroke: resolve(stroke),
      // Where the paint came from decides how it may be recoloured: a
      // currentColor layer follows the chosen colour, while an authored
      // literal (a white knockout, a brand colour) is left alone unless the
      // user explicitly picks a secondary colour.
      fillSource: fill === 'currentColor' ? 'current' : 'literal',
      strokeSource: stroke === 'currentColor' ? 'current' : 'literal',
      fillOpacity: Number.isFinite(fillOpacity) ? fillOpacity : 1,
      strokeOpacity: Number.isFinite(strokeOpacity) ? strokeOpacity : 1,
      painted: state.display !== 'none' && state.visibility !== 'hidden',
    });
  }

  return { tokens, elements, computed, cssRules };
}

/** The root viewBox in user units, or null when the SVG does not declare one. */
function viewBoxOf(root) {
  const attrs = root?.attrs ?? {};
  const parts = String(attrs.viewBox ?? '')
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);
  if (parts.length === 4 && parts.every(Number.isFinite)) return { x: parts[0], y: parts[1], w: parts[2], h: parts[3] };
  const w = Number(attrs.width);
  const h = Number(attrs.height);
  if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) return { x: 0, y: 0, w, h };
  return null;
}

/**
 * The "background disc" pattern: a large centred <circle> with every other
 * painted shape sitting on top of it inside its bounds (the Atlassian blob,
 * where a solid disc swallows its own glyph). Those circles become a
 * separate layer so the glyph can stay full strength while the disc renders
 * as a tint behind it. Icons whose other shapes live outside the circle
 * (three-dot loaders, side-by-side badges) are not backgrounds and are
 * returned as [].
 */
function findBackgroundDisc(elements, computed) {
  const root = elements.find((node) => node.tag === 'svg');
  const box = viewBoxOf(root);
  if (!box) return [];
  const min = Math.min(box.w, box.h);
  const midX = box.x + box.w / 2;
  const midY = box.y + box.h / 2;

  const painted = [];
  for (const node of elements) {
    if (!SHAPE_TAGS.has(node.tag) || node.masked) continue;
    const info = computed.get(node);
    if (!info?.painted) continue;
    const paintable = (info.fill && !info.fill.startsWith('url(')) || (info.stroke && !info.stroke.startsWith('url('));
    if (!paintable) continue;
    painted.push(node);
  }
  if (painted.length < 2) return [];

  const candidates = painted.filter((node) => {
    if (node.tag !== 'circle' || !computed.get(node).fill) return false;
    const r = Number(node.attrs.r);
    const cx = Number(node.attrs.cx ?? 0);
    const cy = Number(node.attrs.cy ?? 0);
    return Number.isFinite(r) && r >= min * 0.35 && Math.abs(cx - midX) <= box.w * 0.15 && Math.abs(cy - midY) <= box.h * 0.15;
  });

  return candidates.filter((disc) => {
    const dr = Number(disc.attrs.r);
    const dcx = Number(disc.attrs.cx ?? 0);
    const dcy = Number(disc.attrs.cy ?? 0);
    const inside = (x, y) => Math.hypot(x - dcx, y - dcy) <= dr * 1.02;
    return painted.every((node) => {
      if (node === disc) return true;
      if (node.tag === 'circle') {
        const r = Number(node.attrs.r) || 0;
        return Math.hypot(Number(node.attrs.cx ?? 0) - dcx, Number(node.attrs.cy ?? 0) - dcy) + r <= dr * 1.02;
      }
      if (node.tag === 'ellipse') {
        const spread = Math.max(Number(node.attrs.rx) || 0, Number(node.attrs.ry) || 0);
        return Math.hypot(Number(node.attrs.cx ?? 0) - dcx, Number(node.attrs.cy ?? 0) - dcy) + spread <= dr * 1.02;
      }
      if (node.tag === 'rect') {
        const x = Number(node.attrs.x ?? 0);
        const y = Number(node.attrs.y ?? 0);
        const w = Number(node.attrs.width ?? 0);
        const h = Number(node.attrs.height ?? 0);
        const rx = Number(node.attrs.rx ?? node.attrs.ry ?? 0);
        const ry = Number(node.attrs.ry ?? node.attrs.rx ?? 0);
        return [
          [x + rx, y + ry],
          [x + w - rx, y + ry],
          [x + rx, y + h - ry],
          [x + w - rx, y + h - ry],
        ].every(([px, py]) => inside(px, py));
      }
      // Paths and text are the glyph itself; their extents are not worth
      // guessing, so they are assumed to sit on the disc.
      return true;
    });
  });
}

/**
 * Classify one SVG:
 *   { kind: 'none' | 'mono' | 'duotone' | 'multicolor', palette: [{ color, count }],
 *     disc: boolean }
 *
 * duotone means a real two-layer icon: one colour with a genuinely faded
 * layer, or two distinct colours. A single colour where everything is faded
 * is just a mono icon drawn lightly. url() paints (gradients) are reported
 * but never recoloured. Mask/clip geometry is ignored entirely. disc marks
 * the mono blob pattern (large centred circle + glyph in one colour) that
 * renderSvg splits into glyph and tinted backdrop.
 */
export function analyseSvg(svg) {
  const { elements, computed } = collect(svg);
  const colors = new Map();
  let fadedLayers = 0;
  let fullLayers = 0;

  for (const node of elements) {
    if (!SHAPE_TAGS.has(node.tag) || node.masked) continue;
    const info = computed.get(node);
    if (!info?.painted) continue;
    const add = (color, opacity) => {
      if (!color || opacity <= 0.02 || color === 'none') return;
      const entry = colors.get(color) ?? { color, count: 0, faded: false };
      entry.count += 1;
      if (opacity < 0.95) {
        entry.faded = true;
        fadedLayers += 1;
      } else {
        fullLayers += 1;
      }
      colors.set(color, entry);
    };
    add(info.fill, info.fillOpacity);
    add(info.stroke, info.strokeOpacity);
  }

  const palette = [...colors.values()].sort((a, b) => b.count - a.count || Number(a.faded) - Number(b.faded));
  const recolorable = palette.some((entry) => !entry.color.startsWith('url('));
  let kind;
  if (palette.length === 0 || !recolorable) kind = 'none';
  else if (palette.length === 1) kind = fadedLayers > 0 && fullLayers > 0 ? 'duotone' : 'mono';
  else if (palette.length <= 2) kind = 'duotone';
  else kind = 'multicolor';

  const disc = kind === 'mono' && findBackgroundDisc(elements, computed).length > 0;

  return { kind, palette: palette.map(({ color, count }) => ({ color, count })), disc };
}

/**
 * Bake <style> block declarations into per-element inline styles and drop
 * the block. Browsers apply an inline <style> inside an SVG to the WHOLE
 * document, so one icon (three-dots) would restyle every other icon on the
 * page - and its rules beat any recolour attribute, so recolouring would
 * not even stick. Inlining keeps the authored cascade (rules still beat
 * presentation attributes, an element's own inline style still wins) while
 * making each SVG self-contained. Pseudo-class rules (:hover, :nth-child)
 * are not baked: they have no static meaning.
 */
export function inlineStyles(svg) {
  if (!/<style[\s>]/i.test(svg)) return svg;
  const { tokens, elements, cssRules } = collect(svg);
  if (!elements.some((node) => node.tag === 'style')) return svg;

  const stylesByToken = new Map();
  for (const node of elements) {
    if (node.tag === 'style') continue;
    const decls = {};
    for (const rule of cssRules) if (matchesSelector(node, rule.selector)) Object.assign(decls, rule.decls);
    if (Object.keys(decls).length === 0) continue;
    const merged = { ...decls, ...node.style };
    stylesByToken.set(node.tokenIndex, Object.entries(merged).map(([key, value]) => `${key}: ${value}`).join('; '));
  }

  const out = [];
  let skippingStyle = false;
  tokens.forEach((token, index) => {
    if (token.type === 'open' && token.name.toLowerCase() === 'style') {
      skippingStyle = !token.selfClose;
      return;
    }
    if (skippingStyle) {
      if (token.type === 'close' && token.name.toLowerCase() === 'style') skippingStyle = false;
      return;
    }
    if (token.type !== 'open') {
      out.push(token.raw);
      return;
    }
    const cssText = stylesByToken.get(index);
    if (cssText === undefined) {
      out.push(token.raw);
      return;
    }
    const styleMatch = /(\sstyle\s*=\s*)("([^"]*)"|'([^']*)')/.exec(token.raw);
    if (styleMatch) {
      const quote = styleMatch[2][0];
      out.push(token.raw.replace(styleMatch[0], `${styleMatch[1]}${quote}${cssText}${quote}`));
    } else {
      out.push(token.raw.replace(/\s*(\/?)>$/, ` style="${cssText}"$1>`));
    }
  });
  return out.join('');
}

function rewriteTag(raw, changes) {
  let out = raw;
  for (const [prop, value] of Object.entries(changes)) {
    if (value === undefined || value === null) continue;
    const attr =
      prop === 'fillOpacity' ? 'fill-opacity' : prop === 'strokeOpacity' ? 'stroke-opacity' : prop === 'strokeWidth' ? 'stroke-width' : prop;
    const attrRe = new RegExp(`(\\s${attr}\\s*=\\s*)("[^"]*"|'[^']*')`);
    if (attrRe.test(out)) out = out.replace(attrRe, `$1"${value}"`);
    else out = out.replace(/\s*(\/?)>$/, ` ${attr}="${value}"$1>`);

    // Inline style wins over attributes, so mirror the change there too.
    const styleMatch = /style\s*=\s*("([^"]*)"|'([^']*)')/.exec(out);
    if (styleMatch) {
      const quote = styleMatch[1][0];
      let cssText = styleMatch[2] ?? styleMatch[3] ?? '';
      const propRe = new RegExp(`(^|;)\\s*${attr}\\s*:\\s*[^;]*`, 'i');
      if (propRe.test(cssText)) cssText = cssText.replace(propRe, `$1${attr}:${value}`);
      else cssText = `${cssText.trim() && !cssText.trim().endsWith(';') ? ';' : ''}${attr}:${value}`;
      out = out.replace(styleMatch[0], `style=${quote}${cssText}${quote}`);
    }
  }
  return out;
}

/**
 * Apply a stroke-width preference to every painted shape that strokes, and to
 * the root as a fallback for inherited users. Shapes that only fill are left
 * alone, and mask/clip geometry is never touched. A no-op when the preference
 * is null, so Auto costs nothing.
 */
function applyStrokeWidth(svg, strokeWidth) {
  if (typeof strokeWidth !== 'number' || !Number.isFinite(strokeWidth) || strokeWidth <= 0) return svg;
  const { tokens, elements, computed } = collect(svg);
  const changes = new Map();
  for (const node of elements) {
    if (!SHAPE_TAGS.has(node.tag) || node.masked) continue;
    const info = computed.get(node);
    if (!info || !info.stroke || info.stroke === 'none') continue;
    changes.set(node.tokenIndex, { strokeWidth });
  }
  const rootIndex = tokens.findIndex((token) => token.type === 'open' && token.name.toLowerCase() === 'svg');
  if (rootIndex >= 0) changes.set(rootIndex, { ...(changes.get(rootIndex) ?? {}), strokeWidth });
  return tokens
    .map((token, index) => {
      if (token.type !== 'open') return token.raw;
      const change = changes.get(index);
      return change ? rewriteTag(token.raw, change) : token.raw;
    })
    .join('');
}

/**
 * Render an SVG with Iconbox's colour options applied.
 *
 * options:
 *   mode: 'auto' | 'original'      original returns the authored colours
 *   primary: string | null        main colour (null = currentColor)
 *   secondary: string | null      second layer colour (null = keep the
 *                                 authored colour of literal layers, so
 *                                 white knockouts survive a single-colour
 *                                 recolour; currentColor layers follow primary)
 *   secondaryOpacity: number|null 0..1 override for the second layer
 *   swap: boolean                 exchange primary and secondary
 *   overrides: Record<string, string>  per-original-colour replacements
 *                                 (multicolour customisation)
 *   strokeWidth: number|null      applied to every stroked shape (and the
 *                                 root); fill-only shapes keep their geometry
 *
 * Mono icons with a background disc (a large centred circle sharing the
 * glyph's colour) render the disc as the secondary layer: a chosen
 * secondary colour at full strength, otherwise a 40% tint of the primary.
 */
export function renderSvg(svg, options = {}) {
  const { mode = 'auto', primary = null, secondary = null, secondaryOpacity = null, swap = false, overrides = {}, strokeWidth = null } = options;
  // Style blocks are baked first: their rules would otherwise beat every
  // recolour attribute and leak document-wide once the SVG is inlined.
  svg = inlineStyles(svg);
  if (mode === 'original') return applyStrokeWidth(svg, strokeWidth);

  const analysis = analyseSvg(svg);
  if (analysis.kind === 'none') return svg;

  const { tokens, elements, computed } = collect(svg);
  const primaryColor = primary ?? 'currentColor';
  let secondaryColor = secondary ?? primaryColor;
  let primaryResolved = primaryColor;
  if (swap) {
    [primaryResolved, secondaryColor] = [secondaryColor, primaryResolved];
  }

  // Mono blob icons split their large centre disc into its own layer: the
  // disc follows the secondary colour (a chosen colour shows solid, no
  // choice means a 40% tint of the primary) while the glyph takes the
  // primary at full strength.
  const discTokens = new Set(analysis.disc ? findBackgroundDisc(elements, computed).map((node) => node.tokenIndex) : []);

  // The dominant recolourable colour; gradients never lead (they are not
  // rewritten, so an icon whose main body is a gradient recolours its
  // remaining layers instead).
  const mainColor = (analysis.palette.find((entry) => !entry.color.startsWith('url(')) ?? analysis.palette[0])?.color ?? null;

  const changesByToken = new Map();
  for (const node of elements) {
    if (!SHAPE_TAGS.has(node.tag) || node.masked) continue;
    const info = computed.get(node);
    if (!info?.painted) continue;

    const change = {};
    const isSecondary = (color, opacity) => {
      if (analysis.kind === 'mono') return false;
      if (analysis.kind === 'duotone') return opacity < 0.95 || (mainColor !== null && color !== mainColor);
      return false;
    };

    // The background disc: recolour it as the secondary layer and let its
    // opacity default to a 40% tint behind the glyph.
    if (discTokens.has(node.tokenIndex)) {
      if (info.fill && !info.fill.startsWith('url(')) change.fill = secondary !== null ? secondaryColor : primaryResolved;
      if (secondaryOpacity !== null) {
        if (node.attrs.opacity !== undefined) change.opacity = secondaryOpacity;
        else change.fillOpacity = secondaryOpacity;
      } else if (info.fillOpacity >= 0.95) {
        change.fillOpacity = secondary !== null ? 1 : 0.4;
      }
      if (Object.keys(change).length > 0) changesByToken.set(node.tokenIndex, change);
      continue;
    }
    // What a secondary layer becomes when the user has not chosen one:
    // currentColor layers follow the primary colour, authored literals keep
    // their meaning (white knockouts stay holes).
    const secondaryTarget = (source) => (secondary !== null ? secondaryColor : source === 'current' ? primaryResolved : null);

    if (info.fill && !info.fill.startsWith('url(')) {
      let next = null;
      if (analysis.kind === 'mono') next = primaryResolved;
      else if (analysis.kind === 'duotone') next = isSecondary(info.fill, info.fillOpacity) ? secondaryTarget(info.fillSource) : primaryResolved;
      else next = overrides[info.fill] ?? null;
      if (next) change.fill = next;
      if (analysis.kind === 'duotone' && isSecondary(info.fill, info.fillOpacity) && secondaryOpacity !== null) {
        if (node.attrs.opacity !== undefined) change.opacity = secondaryOpacity;
        else change.fillOpacity = secondaryOpacity;
      }
    }
    if (info.stroke && !info.stroke.startsWith('url(')) {
      let next = null;
      if (analysis.kind === 'mono') next = primaryResolved;
      else if (analysis.kind === 'duotone') next = isSecondary(info.stroke, info.strokeOpacity) ? secondaryTarget(info.strokeSource) : primaryResolved;
      else next = overrides[info.stroke] ?? null;
      if (next) change.stroke = next;
      if (analysis.kind === 'duotone' && isSecondary(info.stroke, info.strokeOpacity) && secondaryOpacity !== null) {
        if (node.attrs.opacity !== undefined) change.opacity = secondaryOpacity;
        else change.strokeOpacity = secondaryOpacity;
      }
    }

    if (Object.keys(change).length > 0) changesByToken.set(node.tokenIndex, change);
  }

  const out = tokens.map((token, index) => {
    if (token.type !== 'open') return token.raw;
    const change = changesByToken.get(index);
    return change ? rewriteTag(token.raw, change) : token.raw;
  });

  // The stroke preference is a geometry override, applied after the colours
  // so it lands on every stroked layer, in exports too.
  return applyStrokeWidth(out.join(''), strokeWidth);
}

/** Resolve any remaining currentColor for exporting (canvas has no CSS context). */
export function materializeSvg(svg, fallbackColor = '#000000') {
  return svg.replace(/currentcolor/gi, fallbackColor);
}

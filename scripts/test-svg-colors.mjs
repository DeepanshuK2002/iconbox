/**
 * SVG colour engine checks: node scripts/test-svg-colors.mjs
 *
 * Exercises the structures icon libraries actually ship: presentation
 * attributes, inline styles, <style> classes, inherited group colours,
 * currentColor, rgb()/named colours, opacity layers, strokes and
 * multicolour palettes.
 */
import assert from 'node:assert/strict';
import { analyseSvg, inlineStyles, materializeSvg, normalizeColor, renderSvg } from '../lib/svg-colors.js';

let passed = 0;
let failed = 0;

function check(label, fn) {
  try {
    fn();
    passed += 1;
    console.log(`ok   ${label}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${label}: ${error.message}`);
  }
}

const wrap = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${inner}</svg>`;

check('normalizes hex, rgb() and named colours', () => {
  assert.equal(normalizeColor('#abc'), '#aabbcc');
  assert.equal(normalizeColor('rgb(255, 0, 0)'), '#ff0000');
  assert.equal(normalizeColor('red'), '#ff0000');
  assert.equal(normalizeColor('currentColor'), 'currentColor');
  assert.equal(normalizeColor('none'), null);
});

check('mono: one attribute colour', () => {
  const svg = wrap('<path d="M0 0h24v24H0z" fill="currentColor"/>');
  assert.equal(analyseSvg(svg).kind, 'mono');
  const out = renderSvg(svg, { primary: '#ff0000' });
  assert.match(out, /fill="#ff0000"/);
  assert.doesNotMatch(out, /currentColor/);
  assert.match(out, /d="M0 0h24v24H0z"/);
});

check('mono: keeps the rest of the document intact', () => {
  const svg = wrap('<path d="M1 2h3v4H1z" fill="#000"/>');
  const out = renderSvg(svg, { primary: '#123456' });
  assert.ok(out.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'));
  assert.ok(out.endsWith('</svg>'));
});

check('duotone: opacity layer is detected', () => {
  const svg = wrap('<path fill="currentColor" d="M0 0h24v24H0z"/><path fill="currentColor" opacity="0.2" d="M2 2h20v20H2z"/>');
  assert.equal(analyseSvg(svg).kind, 'duotone');
});

check('duotone: independent primary/secondary colours', () => {
  const svg = wrap('<path fill="currentColor" d="M0 0h24v24H0z"/><path fill="currentColor" opacity="0.2" d="M2 2h20v20H2z"/>');
  const out = renderSvg(svg, { primary: '#111111', secondary: '#00ff00' });
  assert.match(out, /fill="#111111"/);
  assert.match(out, /fill="#00ff00"/);
});

check('duotone: secondary opacity overrides the element opacity', () => {
  const svg = wrap('<path fill="currentColor" d="M0 0h24v24H0z"/><path fill="currentColor" opacity="0.2" d="M2 2h20v20H2z"/>');
  const out = renderSvg(svg, { primary: '#111111', secondary: '#222222', secondaryOpacity: 0.4 });
  assert.match(out, /opacity="0.4"/);
  assert.doesNotMatch(out, /opacity="0.2"/);
});

check('duotone: swap exchanges the layers', () => {
  const svg = wrap('<path fill="currentColor" d="M0 0h24v24H0z"/><path fill="currentColor" opacity="0.2" d="M2 2h20v20H2z"/>');
  const out = renderSvg(svg, { primary: '#111111', secondary: '#222222', swap: true });
  assert.match(out, /<path fill="#222222" d="M0 0h24v24H0z"/);
  assert.match(out, /fill="#111111" opacity="0.2"/);
});

check('duotone: two explicit colours', () => {
  const svg = wrap('<path fill="#ff0000" d="M0 0h24v24H0z"/><path fill="#00ff00" d="M2 2h20v20H2z"/>');
  assert.equal(analyseSvg(svg).kind, 'duotone');
  const out = renderSvg(svg, { primary: '#123456', secondary: '#654321' });
  assert.match(out, /fill="#123456"/);
  assert.match(out, /fill="#654321"/);
});

check('duotone: white knockout counts as a second colour', () => {
  const svg = wrap('<circle cx="12" cy="12" r="10" fill="#000"/><path fill="#fff" d="M8 8h8v8H8z"/>');
  assert.equal(analyseSvg(svg).kind, 'duotone');
});

check('multicolour: palette detected and overridden individually', () => {
  const svg = wrap('<path fill="#ff0000" d="M0 0h1v1H0z"/><path fill="#00ff00" d="M0 0h2v2H0z"/><path fill="#0000ff" d="M0 0h3v3H0z"/>');
  const analysis = analyseSvg(svg);
  assert.equal(analysis.kind, 'multicolor');
  assert.equal(analysis.palette.length, 3);
  const out = renderSvg(svg, { overrides: { '#00ff00': '#123123' } });
  assert.match(out, /fill="#123123"/);
  assert.match(out, /fill="#ff0000"/);
  assert.match(out, /fill="#0000ff"/);
});

check('inherited group colour', () => {
  const svg = wrap('<g fill="#333"><path d="M0 0h24v24H0z"/></g>');
  const analysis = analyseSvg(svg);
  assert.equal(analysis.kind, 'mono');
  assert.equal(analysis.palette[0].color, '#333333');
  const out = renderSvg(svg, { primary: '#ff0000' });
  assert.match(out, /<path d="M0 0h24v24H0z" fill="#ff0000"/);
});

check('inline style is read and mirrored on rewrite', () => {
  const svg = wrap('<path style="fill:#abc" d="M0 0h24v24H0z"/>');
  assert.equal(analyseSvg(svg).palette[0].color, '#aabbcc');
  const out = renderSvg(svg, { primary: '#ff0000' });
  assert.match(out, /fill:#ff0000/);
  assert.match(out, /fill="#ff0000"/);
});

check('CSS class rules from <style>', () => {
  const svg = wrap('<style>.brand { fill: #f00; }</style><path class="brand" d="M0 0h24v24H0z"/>');
  assert.equal(analyseSvg(svg).palette[0].color, '#ff0000');
  const out = renderSvg(svg, { primary: '#00ff00' });
  assert.match(out, /fill="#00ff00"/);
});

check('rgb() and named colours unify', () => {
  const svg = wrap('<path fill="rgb(255, 0, 0)" d="M0 0h1v1H0z"/><path fill="red" d="M0 0h2v2H0z"/>');
  const analysis = analyseSvg(svg);
  assert.equal(analysis.palette.length, 1);
  assert.equal(analysis.palette[0].color, '#ff0000');
});

check('stroke-only icon', () => {
  const svg = wrap('<path fill="none" stroke="currentColor" d="M4 4h16v16H4z"/>');
  assert.equal(analyseSvg(svg).kind, 'mono');
  const out = renderSvg(svg, { primary: '#00ff00' });
  assert.match(out, /stroke="#00ff00"/);
  assert.match(out, /fill="none"/);
});

check('currentColor follows an inherited color', () => {
  const svg = wrap('<g color="#0000ff"><path fill="currentColor" d="M0 0h1v1H0z"/></g>');
  assert.equal(analyseSvg(svg).palette[0].color, '#0000ff');
});

check('original mode returns the SVG untouched', () => {
  const svg = wrap('<path fill="currentColor" d="M0 0h24v24H0z"/><path fill="#f00" d="M2 2h20v20H2z"/>');
  assert.equal(renderSvg(svg, { mode: 'original' }), svg);
});

check('nothing painted stays untouched', () => {
  const svg = wrap('<g><title>x</title></g>');
  assert.equal(analyseSvg(svg).kind, 'none');
  assert.equal(renderSvg(svg, { primary: '#ff0000' }), svg);
});

check('materializeSvg resolves currentColor for export', () => {
  assert.equal(materializeSvg('<path fill="currentColor"/>', '#123456'), '<path fill="#123456"/>');
});

check('white knockout survives a single-colour recolour', () => {
  const svg = wrap('<circle cx="12" cy="12" r="10" fill="#000"/><circle cx="12" cy="12" r="6" fill="#fff"/>');
  const out = renderSvg(svg, { primary: '#34c759' });
  assert.match(out, /fill="#34c759"/);
  assert.match(out, /fill="#fff"/, 'the white cut-out must stay white');
});

check('white knockout is recoloured only when a secondary is chosen', () => {
  const svg = wrap('<circle cx="12" cy="12" r="10" fill="#000"/><circle cx="12" cy="12" r="6" fill="#fff"/>');
  const out = renderSvg(svg, { primary: '#34c759', secondary: '#0a84ff' });
  assert.match(out, /fill="#34c759"/);
  assert.match(out, /fill="#0a84ff"/);
  assert.doesNotMatch(out, /#fff/);
});

check('mask geometry is never recoloured', () => {
  const svg = wrap('<defs><mask id="m"><rect width="24" height="24" fill="#fff"/><circle cx="12" cy="12" r="4" fill="#000"/></mask></defs><g mask="url(#m)"><path fill="currentColor" d="M0 0h24v24H0z"/></g>');
  assert.equal(analyseSvg(svg).kind, 'mono', 'mask colours must not classify the icon');
  const out = renderSvg(svg, { primary: '#34c759' });
  assert.match(out, /<rect width="24" height="24" fill="#fff"\/>/, 'mask rect keeps its luminance colour');
  assert.match(out, /<circle cx="12" cy="12" r="4" fill="#000"\/>/);
  assert.match(out, /<path fill="#34c759"/, 'the visible shape is recoloured');
});

check('clipPath geometry is never recoloured', () => {
  const svg = wrap('<defs><clipPath id="c"><rect width="12" height="12" fill="#fff"/></clipPath></defs><path clip-path="url(#c)" fill="currentColor" d="M0 0h24v24H0z"/>');
  const out = renderSvg(svg, { primary: '#34c759' });
  assert.match(out, /<rect width="12" height="12" fill="#fff"\/>/);
  assert.match(out, /<path clip-path="url\(#c\)" fill="#34c759"/);
});

check('a fully faded single-colour icon is mono, not duotone', () => {
  const svg = wrap('<path fill="currentColor" opacity="0.5" d="M0 0h24v24H0z"/><path fill="currentColor" opacity="0.5" d="M2 2h20v20H2z"/>');
  assert.equal(analyseSvg(svg).kind, 'mono');
  const out = renderSvg(svg, { primary: '#34c759', secondary: '#0a84ff' });
  assert.match(out, /fill="#34c759"/, 'primary applies to every layer');
  assert.doesNotMatch(out, /#0a84ff/, 'there is no second layer to recolour');
});

check('a mixed-opacity single-colour icon stays duotone', () => {
  const svg = wrap('<path fill="currentColor" d="M0 0h24v24H0z"/><path fill="currentColor" opacity="0.5" d="M2 2h20v20H2z"/>');
  assert.equal(analyseSvg(svg).kind, 'duotone');
});

check('gradient-only icons are left completely alone', () => {
  const svg = wrap('<defs><linearGradient id="g"><stop stop-color="#f00"/><stop stop-color="#00f"/></linearGradient></defs><path fill="url(#g)" d="M0 0h24v24H0z"/>');
  assert.equal(analyseSvg(svg).kind, 'none');
  assert.equal(renderSvg(svg, { primary: '#34c759' }), svg);
});

check('gradients keep their url while sibling layers recolour', () => {
  const svg = wrap('<defs><linearGradient id="g"><stop stop-color="#f00"/></linearGradient></defs><path fill="url(#g)" d="M0 0h1v1H0z"/><path fill="currentColor" d="M0 0h2v2H0z"/>');
  const out = renderSvg(svg, { primary: '#34c759' });
  assert.match(out, /fill="url\(#g\)"/, 'the gradient reference survives');
  assert.match(out, /fill="#34c759"/);
});

check('strokeWidth reaches every stroked shape, never fill-only ones', () => {
  const authoredChild = wrap('<path stroke-width="3" fill="none" stroke="currentColor" d="M0 0h24"/>');
  const out1 = renderSvg(authoredChild, { strokeWidth: 2 });
  assert.match(out1, /<svg[^>]*stroke-width="2"/, 'root gets the preference');
  assert.match(out1, /<path[^>]*stroke-width="2"/, 'the authored child width is overridden');

  const authoredRoot = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="1"><path fill="none" stroke="currentColor" d="M0 0h24"/></svg>';
  const out2 = renderSvg(authoredRoot, { strokeWidth: 2 });
  assert.match(out2, /<svg[^>]*stroke-width="2"/, 'the root preference replaces the authored root width');

  const out3 = renderSvg(authoredChild, {});
  assert.doesNotMatch(out3, /<svg[^>]*stroke-width/, 'no strokeWidth option, no baked root attribute');

  const mixed = wrap('<rect width="8" height="8" fill="currentColor"/><path fill="none" stroke="currentColor" d="M0 0h24"/>');
  const out4 = renderSvg(mixed, { strokeWidth: 1.5, primary: '#34c759' });
  assert.match(out4, /<path[^>]*stroke-width="1.5"/, 'the stroked path adjusts');
  assert.doesNotMatch(out4, /<rect[^>]*stroke-width/, 'the fill-only rect is untouched');

  const original = renderSvg(authoredChild, { mode: 'original', strokeWidth: 2.5 });
  assert.match(original, /stroke-width="2.5"/, 'stroke adjusts in original-colour mode too');
  assert.match(original, /stroke="currentColor"/, 'original mode keeps the authored colours');
});

check('background disc: detected on mono blob icons', () => {
  const blob = wrap('<circle cx="12" cy="12" r="10" fill="currentColor"/><path fill="currentColor" d="M11 7h2v10h-2z"/>');
  const analysis = analyseSvg(blob);
  assert.equal(analysis.kind, 'mono');
  assert.equal(analysis.disc, true);

  // A lone disc is the icon itself, not a background.
  assert.equal(analyseSvg(wrap('<circle cx="12" cy="12" r="10" fill="currentColor"/>')).disc, false);

  // Shapes outside the centred circle mean side-by-side badges, not a
  // background (the three-dot loader pattern).
  const dots = wrap('<circle cx="12" cy="12" r="9" fill="currentColor"/><circle cx="1" cy="12" r="3" fill="currentColor"/>');
  assert.equal(analyseSvg(dots).disc, false);
  assert.doesNotMatch(renderSvg(dots, { primary: '#34c759' }), /fill-opacity/);

  // Two real colours is a duotone icon; the disc split never applies.
  const twoTone = wrap('<circle cx="12" cy="12" r="10" fill="#000"/><circle cx="12" cy="12" r="6" fill="#fff"/>');
  assert.equal(analyseSvg(twoTone).disc, false);
});

check('background disc: glyph takes the primary, disc becomes a 40% tint', () => {
  const blob = wrap('<circle cx="12" cy="12" r="10" fill="currentColor"/><path fill="currentColor" d="M11 7h2v10h-2z"/>');
  const out = renderSvg(blob, { primary: '#34c759' });
  assert.match(out, /<circle[^>]*fill="#34c759"[^>]*fill-opacity="0.4"/, 'disc is the primary at 40%');
  assert.match(out, /<path fill="#34c759"/, 'glyph takes the primary');
  assert.doesNotMatch(out, /<path[^>]*fill-opacity/, 'the glyph stays at full strength');
});

check('background disc: a chosen circle colour paints the disc solid', () => {
  const blob = wrap('<circle cx="12" cy="12" r="10" fill="currentColor"/><path fill="currentColor" d="M11 7h2v10h-2z"/>');
  const out = renderSvg(blob, { primary: '#34c759', secondary: '#0a84ff' });
  assert.match(out, /<circle[^>]*fill="#0a84ff"[^>]*fill-opacity="1"/, 'circle colour wins at full strength');
  assert.match(out, /<path fill="#34c759"/, 'glyph keeps the primary');
});

check('background disc: circle opacity slider overrides the tint', () => {
  const blob = wrap('<circle cx="12" cy="12" r="10" fill="currentColor"/><path fill="currentColor" d="M11 7h2v10h-2z"/>');
  const out = renderSvg(blob, { primary: '#34c759', secondaryOpacity: 0.7 });
  assert.match(out, /<circle[^>]*fill="#34c759"[^>]*fill-opacity="0.7"/);
  const solid = renderSvg(blob, { primary: '#34c759', secondary: '#0a84ff', secondaryOpacity: 0.7 });
  assert.match(solid, /<circle[^>]*fill="#0a84ff"[^>]*fill-opacity="0.7"/);
  const original = renderSvg(blob, { mode: 'original', primary: '#34c759' });
  assert.equal(original, blob, 'original mode keeps the authored document');
});

check('style blocks are baked into inline styles (no document-wide leak)', () => {
  const svg = wrap('<style>circle { fill: #fff; }</style><circle cx="12" cy="12" r="10"/>');
  const out = inlineStyles(svg);
  assert.doesNotMatch(out, /<style/, 'the block is removed');
  assert.match(out, /<circle[^>]*style="fill: #fff"/, 'the rule lands on the element');

  // Because the rule no longer beats presentation attributes globally, a
  // recolour actually sticks.
  const recolored = renderSvg(svg, { primary: '#34c759' });
  assert.doesNotMatch(recolored, /#fff/);
  assert.match(recolored, /#34c759/);
});

check('an element’s own inline style beats the baked rule', () => {
  const svg = wrap('<style>path { fill: #f00; }</style><path style="fill:#00f" d="M0 0h1v1H0z"/>');
  const out = inlineStyles(svg);
  assert.match(out, /style="fill: #00f"/);
  assert.doesNotMatch(out, /#f00/);
});

check('pseudo-class rules are not baked and icons without styles pass through', () => {
  const svg = wrap('<style>circle:hover { fill: #f00; }</style><circle cx="12" cy="12" r="5"/>');
  const out = inlineStyles(svg);
  assert.doesNotMatch(out, /<style/);
  assert.doesNotMatch(out, /style=/);
  const plain = wrap('<path fill="#000" d="M0 0h1v1H0z"/>');
  assert.equal(inlineStyles(plain), plain, 'no style block means no work');
});

check('CDATA-wrapped style blocks are read and baked', () => {
  const svg = wrap('<style type="text/css"><![CDATA[ circle { fill: #fff; } ]]></style><circle cx="12" cy="12" r="10"/>');
  const out = inlineStyles(svg);
  assert.doesNotMatch(out, /<style/);
  assert.match(out, /<circle[^>]*style="fill: #fff"/);
  assert.equal(analyseSvg(svg).palette[0].color, '#ffffff', 'the CDATA rule counts for analysis');
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);

import { transform as lightningTransform } from 'lightningcss';
import postcss, { type AtRule, type ChildNode, type Container, type Rule } from 'postcss';
import type { Plugin } from 'vite';

/**
 * Splits a CSS shorthand value by top-level whitespace (respecting parentheses like `calc(...)`).
 */
function splitTopLevelValues(value: string): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;

  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);

    if (/\s/.test(ch) && depth === 0) {
      if (current) {
        parts.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  return parts;
}

/**
 * Unwraps `:where(...)` / `:is(...)` wrapper ONLY when safe (single simple/compound selector
 * or comma-free group) so Chromium < 88 / older Smart TV WebViews apply Tailwind rules such as
 * `.space-y-*`, `.divide-y*`, and base form resets instead of dropping the whole rule.
 */
function unwrapWherePseudo(selector: string): string {
  let out = selector;
  const markers = [':where('];

  for (const marker of markers) {
    let safety = 0;
    while (out.includes(marker) && safety < 20) {
      safety++;
      const idx = out.indexOf(marker);
      if (idx === -1) break;
      const start = idx + marker.length;
      let depth = 1;
      let end = start;
      while (end < out.length && depth > 0) {
        if (out[end] === '(') depth++;
        else if (out[end] === ')') depth--;
        end++;
      }
      if (depth !== 0) break;
      const inner = out.slice(start, end - 1).trim();
      // If inner has no top-level comma, replacing `:where(inner)` with `inner` is always valid CSS.
      let topComma = false;
      let d = 0;
      for (let i = 0; i < inner.length; i++) {
        if (inner[i] === '(') d++;
        else if (inner[i] === ')') d = Math.max(0, d - 1);
        else if (inner[i] === ',' && d === 0) {
          topComma = true;
          break;
        }
      }
      if (!topComma && !inner.includes(':is(')) {
        out = out.slice(0, idx) + inner + out.slice(end);
      } else {
        // Avoid infinite loop when comma list / nested :is() cannot be blindly unwrapped
        break;
      }
    }
  }

  return out;
}

/**
 * Flattens all CSS `@layer` blocks into normal unlayered CSS preserving cascade order.
 * Older Smart TV browsers (Android TV WebView < 99, Tizen < 7, webOS < 22) ignore `@layer`,
 * which otherwise drops 100% of Tailwind CSS v4 utilities.
 */
function flattenLayers(root: Container): void {
  const layerOrder: string[] = [];
  const layerBuckets = new Map<string, ChildNode[]>();
  const unlayered: ChildNode[] = [];

  root.nodes?.slice().forEach((node) => {
    if (node.type === 'atrule' && node.name === 'layer') {
      const name = node.params.trim();
      if (!node.nodes || node.nodes.length === 0) {
        name
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .forEach((n) => {
            if (!layerOrder.includes(n)) layerOrder.push(n);
          });
      } else {
        if (!layerOrder.includes(name)) layerOrder.push(name);
        if (!layerBuckets.has(name)) layerBuckets.set(name, []);
        flattenLayers(node);
        layerBuckets.get(name)!.push(...node.nodes);
      }
    } else {
      if (node.type === 'atrule' && node.nodes) {
        flattenLayers(node);
      }
      unlayered.push(node);
    }
  });

  root.removeAll();
  for (const name of layerOrder) {
    const bucket = layerBuckets.get(name);
    if (!bucket) continue;
    for (const child of bucket) {
      root.append(child);
    }
  }
  for (const child of unlayered) {
    root.append(child);
  }
}

function addLogicalAndTransformFallbacks(root: postcss.Root): void {
  root.walkRules((rule: Rule) => {
    // Skip complex/unsupported pseudo wrappers in older Smart TV WebViews
    if (rule.selector.includes(':where(')) {
      const cleaned = unwrapWherePseudo(rule.selector);
      if (cleaned !== rule.selector) {
        rule.selector = cleaned;
      }
    }

    // Add physical property fallbacks BEFORE modern logical shorthands (Chrome < 87)
    rule.walkDecls((decl) => {
      const prop = decl.prop;
      const val = decl.value;
      const parts = splitTopLevelValues(val);

      if (prop === 'inset') {
        const [v1 = val, v2 = v1, v3 = v1, v4 = v2] = parts;
        decl.cloneBefore({ prop: 'top', value: v1 });
        decl.cloneBefore({ prop: 'right', value: v2 });
        decl.cloneBefore({ prop: 'bottom', value: v3 });
        decl.cloneBefore({ prop: 'left', value: v4 });
      } else if (prop === 'inset-inline') {
        const [v1 = val, v2 = v1] = parts;
        decl.cloneBefore({ prop: 'left', value: v1 });
        decl.cloneBefore({ prop: 'right', value: v2 });
      } else if (prop === 'inset-block') {
        const [v1 = val, v2 = v1] = parts;
        decl.cloneBefore({ prop: 'top', value: v1 });
        decl.cloneBefore({ prop: 'bottom', value: v2 });
      } else if (prop === 'padding-inline') {
        const [v1 = val, v2 = v1] = parts;
        decl.cloneBefore({ prop: 'padding-left', value: v1 });
        decl.cloneBefore({ prop: 'padding-right', value: v2 });
      } else if (prop === 'padding-block') {
        const [v1 = val, v2 = v1] = parts;
        decl.cloneBefore({ prop: 'padding-top', value: v1 });
        decl.cloneBefore({ prop: 'padding-bottom', value: v2 });
      } else if (prop === 'margin-inline') {
        const [v1 = val, v2 = v1] = parts;
        decl.cloneBefore({ prop: 'margin-left', value: v1 });
        decl.cloneBefore({ prop: 'margin-right', value: v2 });
      } else if (prop === 'margin-block') {
        const [v1 = val, v2 = v1] = parts;
        decl.cloneBefore({ prop: 'margin-top', value: v1 });
        decl.cloneBefore({ prop: 'margin-bottom', value: v2 });
      } else if (prop === 'translate') {
        const [tx = '0', ty = '0'] = parts;
        decl.replaceWith({ prop: 'transform', value: `translate(${tx}, ${ty})` });
      } else if (prop === 'rotate') {
        decl.replaceWith({ prop: 'transform', value: `rotate(${val})` });
      } else if (prop === 'scale') {
        const [sx = '1', sy = sx] = parts;
        decl.replaceWith({ prop: 'transform', value: `scale(${sx}, ${sy})` });
      }
    });
  });

  // Remove empty @supports blocks left behind if any
  root.walkAtRules('supports', (atRule: AtRule) => {
    if (!atRule.nodes || atRule.nodes.length === 0) {
      atRule.remove();
    }
  });
}

const BASELINE_TW_VARS_CSS = `
*, :before, :after {
  box-sizing: border-box;
  border-width: 0;
  border-style: solid;
  --tw-border-style: solid;
  --tw-translate-x: 0;
  --tw-translate-y: 0;
  --tw-translate-z: 0;
  --tw-scale-x: 1;
  --tw-scale-y: 1;
  --tw-scale-z: 1;
  --tw-space-y-reverse: 0;
  --tw-divide-y-reverse: 0;
  --tw-shadow: 0 0 #0000;
  --tw-shadow-color: initial;
  --tw-inset-shadow: 0 0 #0000;
  --tw-ring-shadow: 0 0 #0000;
  --tw-inset-ring-shadow: 0 0 #0000;
  --tw-ring-offset-width: 0px;
  --tw-ring-offset-color: #fff;
  --tw-ring-offset-shadow: 0 0 #0000;
}
html, body, #root {
  margin: 0;
  padding: 0;
  font-family: "Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
`;

export function transformCssForSmartTv(rawCss: string, filename = 'app.css'): string {
  const root = postcss.parse(rawCss);
  flattenLayers(root);
  addLogicalAndTransformFallbacks(root);

  const combined = `${BASELINE_TW_VARS_CSS}\n${root.toString()}`;
  const result = lightningTransform({
    filename,
    code: Buffer.from(combined),
    minify: true,
    targets: {
      // Compatible with older Android TV WebView, Samsung Tizen, LG webOS
      chrome: 60 << 16,
      safari: 11 << 16,
    },
  });

  return result.code.toString();
}

export function smartTvCssCompatPlugin(): Plugin {
  return {
    name: 'smart-tv-css-compat',
    apply: 'build',
    generateBundle(_options, bundle) {
      for (const [fileName, asset] of Object.entries(bundle)) {
        if (asset.type === 'asset' && fileName.endsWith('.css')) {
          const source =
            typeof asset.source === 'string'
              ? asset.source
              : Buffer.from(asset.source).toString('utf8');
          asset.source = transformCssForSmartTv(source, fileName);
        }
      }
    },
  };
}

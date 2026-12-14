import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error The build validator is a plain Node module shared with CI.
import { assertWechatStyleSyntax } from '../../../scripts/verify-mini-styles.mjs';

const directories: string[] = [];
function fixture(css: string) {
  const root = mkdtempSync(resolve(tmpdir(), 'heban-wxss-'));
  directories.push(root);
  mkdirSync(resolve(root, 'pages/camera'), { recursive: true });
  writeFileSync(resolve(root, 'pages/camera/index.wxss'), css);
  return root;
}
afterEach(() => {
  directories.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true }));
});

describe('WXSS build compatibility', () => {
  it('rejects a scoped universal selector inside a page media query', () => {
    expect(() =>
      assertWechatStyleSyntax(
        fixture(
          '@media(prefers-reduced-motion:reduce){.page[data-v-123] *[data-v-123],.camera-submit[data-v-123]{animation:none}}',
        ),
      ),
    ).toThrow('WXSS 不支持通配选择器');
  });
  it('accepts explicit selectors, keyframes, comments and attribute substring matching', () => {
    expect(() =>
      assertWechatStyleSyntax(
        fixture(
          '/* * decorative note */ @media(prefers-reduced-motion:reduce){.page[data-v-123],.card[data-v-123]{animation:none}} @keyframes show{0%{opacity:0}100%{opacity:1}} [title*="food"]{color:green}',
        ),
      ),
    ).not.toThrow();
  });
});

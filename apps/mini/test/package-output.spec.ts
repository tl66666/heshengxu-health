import { mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const artwork = 'artwork/0123456789abcdef0123.png';
const verifier = fileURLToPath(new URL('../../../scripts/verify-mini-build.mjs', import.meta.url));
const finalizer = fileURLToPath(
  new URL('../../../scripts/finalize-mini-build.mjs', import.meta.url),
);

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'heban-package-'));
  const files: Record<string, string> = {
    'app.json': JSON.stringify({ pages: ['home', 'community', 'chat'] }),
    'app.js': `const art = '/${artwork}';`,
    'pages/onboarding/OnboardingPage.js': '',
    'pages/onboarding/onboarding-flow.js': '',
    'pages/home/HomePage.js': '',
    'pages/records/RecordsPage.js': '',
    'pages/plan/PlanPage.js': '',
    'pages/xuxu/XuxuPage.js': '',
    'pages/me/MePage.js': '',
    'components/MiniTabBar.js': '',
    [artwork]: 'packaged PNG bytes',
    'app.wxss':
      '.lean-page{padding:1px}.lean-page .tabs{display:flex}.lean-page .week-control{display:flex}.hero-date-stamp{display:flex}.journal-scene{position:absolute}.books-on-shelf{display:flex}.version-hero-title{font-size:20px}',
  };
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), content);
  }
  return root;
}

describe('upload output safety', () => {
  it('keeps packaged artwork while removing only CDN bitmap copies, and rejects missing artwork', () => {
    const root = fixture();
    try {
      mkdirSync(join(root, 'static'), { recursive: true });
      writeFileSync(join(root, 'static', 'remote.png'), 'remote copy');
      const staleArtwork = join(root, 'artwork', 'ffffffffffffffffffff.png');
      writeFileSync(staleArtwork, 'old generated copy');
      const finalized = spawnSync(process.execPath, [finalizer, root], {
        env: { ...process.env, VITE_MINI_ASSET_BASE_URL: 'https://assets.example.com' },
        encoding: 'utf8',
      });
      expect(finalized.status, finalized.stderr).toBe(0);
      expect(existsSync(join(root, 'static', 'remote.png'))).toBe(false);
      expect(existsSync(join(root, artwork))).toBe(true);
      expect(existsSync(staleArtwork)).toBe(false);
      expect(spawnSync(process.execPath, [verifier, root]).status).toBe(0);
      unlinkSync(join(root, artwork));
      expect(existsSync(join(root, artwork))).toBe(false);
      const broken = spawnSync(process.execPath, [verifier, root], { encoding: 'utf8' });
      expect(broken.status, broken.stderr).toBe(1);
      expect(broken.stderr).toContain(artwork);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('rejects 1.9 MiB of source before it can exceed the 2 MB upload limit after compilation', () => {
    const root = fixture();
    try {
      writeFileSync(join(root, 'oversized.js'), Buffer.alloc(Math.ceil(1.9 * 1024 * 1024), 32));
      const result = spawnSync(process.execPath, [verifier, root], { encoding: 'utf8' });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('1.75 MiB');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

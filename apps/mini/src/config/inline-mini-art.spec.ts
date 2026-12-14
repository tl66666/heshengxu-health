import { afterEach, describe, expect, it, vi } from 'vitest';
import { inlineMiniArtPlugin } from '../../build/inline-mini-art.js';

const png =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jN3sAAAAASUVORK5CYII=';
const source = `export const art = 'data:image/png;base64,${png}';`;

function transform(input: string, id: string, platform = 'mp-weixin') {
  const plugin = inlineMiniArtPlugin(platform);
  const emitFile = vi.fn();
  const hook = plugin.transform;
  if (typeof hook !== 'function') throw new Error('Missing transform');
  return { result: Reflect.apply(hook, { emitFile }, [input, id]), emitFile };
}

afterEach(() => vi.unstubAllEnvs());

describe('packaged mini artwork', () => {
  it('emits the exact PNG bytes and a deterministic local URL without Base64 overhead', () => {
    vi.stubEnv('UNI_PLATFORM', 'mp-weixin');
    const { result, emitFile } = transform(source, 'D:/mini/src/features/community/art.ts');
    expect(emitFile).toHaveBeenCalledOnce();
    const asset = emitFile.mock.calls[0]![0];
    expect(asset.source.equals(Buffer.from(png, 'base64'))).toBe(true);
    expect(asset.fileName).toMatch(/^artwork\/[a-f0-9]{20}\.png$/u);
    expect(result.code).toBe(`export const art = '/${asset.fileName}';`);
    expect(transform(source, 'D:/mini/src/features/community/art.ts').result.code).toBe(
      result.code,
    );
  });

  it('preserves inline CSS JPEG textures, App builds, and unrelated modules', () => {
    vi.stubEnv('UNI_PLATFORM', 'mp-weixin');
    expect(
      transform(
        "const paper = 'data:image/jpeg;base64,abcd';",
        'D:/mini/src/features/lean-muscle/visual-art.ts',
      ).result,
    ).toBeNull();
    expect(transform(source, 'D:/mini/src/features/community/art.spec.ts').result).toBeNull();
    expect(transform(source, 'D:/mini/node_modules/example/art.ts').result).toBeNull();
    expect(transform(source, 'D:/mini/src/features/community/art.ts', 'app').result).toBeNull();
  });
});

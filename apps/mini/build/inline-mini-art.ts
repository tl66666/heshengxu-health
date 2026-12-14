import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';

// PNGs are used by <image>; paper textures used as CSS backgrounds stay inline.
// Keep the exact original bytes/alpha/dimensions, without the Base64 expansion.
export function inlineMiniArtPlugin(platform = process.env.UNI_PLATFORM): Plugin {
  return {
    name: 'heban-package-inline-art',
    enforce: 'pre',
    transform(source, id) {
      if (platform !== 'mp-weixin') return null;
      if (!/\/src\/features\/.*(?:art|decoration)\.ts$/u.test(id.replace(/\\/gu, '/'))) return null;
      const code = source.replace(
        /data:image\/png;base64,([A-Za-z0-9+/=]+)/gu,
        (_url, encoded: string) => {
          const bytes = Buffer.from(encoded, 'base64');
          const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 20);
          const fileName = `artwork/${hash}.png`;
          this.emitFile({ type: 'asset', fileName, source: bytes });
          return `/${fileName}`;
        },
      );
      return code === source ? null : { code, map: null };
    },
  };
}

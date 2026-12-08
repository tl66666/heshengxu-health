/// <reference types="vite/client" />
import { reactive } from 'vue';

const DEFAULT_ASSET_BASE_URL = 'https://tl-d2ghzbl1p09ccaae3-1474520495.tcloudbaseapp.com/heban';
const CACHE_KEY = 'heban.remote-assets.v2';
const BITMAP_PATH = /^\/?static\/.+\.(?:png|jpe?g|webp|gif)$/iu;

// Warm shared UI only; page-specific illustrations download when first rendered.
export const CRITICAL_ASSET_PATHS = [
  'static/illustrations/xuxu-avatar.png',
  'static/icons/watercolor/water-drop.png',
  'static/icons/watercolor/activity.png',
  'static/icons/watercolor/mood-smile.png',
] as const;

const cachedAssets = reactive<Record<string, string>>({});
const pending = new Map<string, Promise<string>>();
const retryAfter = new Map<string, number>();
const RETRY_DELAY_MS = 60_000;
let loaded = false;

function normalizePath(path: string) {
  return path.replace(/^\/+/, '');
}

function loadCache() {
  if (loaded) return;
  loaded = true;
  try {
    const stored = uni.getStorageSync(CACHE_KEY);
    if (stored && typeof stored === 'object') {
      for (const [path, localPath] of Object.entries(stored)) {
        if (BITMAP_PATH.test(path) && typeof localPath === 'string' && localPath.trim())
          cachedAssets[normalizePath(path)] = localPath;
      }
    }
  } catch {
    // Remote URLs remain available when storage is unavailable.
  }
}

function validatedCachedAsset(path: string) {
  const cached = cachedAssets[path];
  if (!cached) return undefined;
  let fileSystem: ReturnType<typeof uni.getFileSystemManager> | undefined;
  try {
    if (typeof uni.getFileSystemManager === 'function') fileSystem = uni.getFileSystemManager();
  } catch {
    // Some App runtimes do not expose the Mini Program file system.
  }
  if (fileSystem && typeof fileSystem.accessSync === 'function') {
    try {
      fileSystem.accessSync(cached);
    } catch {
      delete cachedAssets[path];
      try {
        uni.setStorageSync(CACHE_KEY, { ...cachedAssets });
      } catch {
        /* In-memory recovery still works. */
      }
      return undefined;
    }
  }
  return cached;
}

export function remoteAssetUrl(path: string) {
  const normalized = normalizePath(path);
  const configured = import.meta.env.VITE_MINI_ASSET_BASE_URL?.trim().replace(/\/+$/u, '');
  const baseUrl = configured?.startsWith('https://') ? configured : DEFAULT_ASSET_BASE_URL;
  return BITMAP_PATH.test(normalized) ? `${baseUrl}/${normalized}` : path;
}

export function resolveCachedAsset(path: string) {
  loadCache();
  const normalized = normalizePath(path);
  const cached = validatedCachedAsset(normalized);
  if (cached) return cached;
  const remote = remoteAssetUrl(path);
  // Start warming every bitmap on first render. The first frame can still use
  // the CDN URL, while subsequent page opens resolve directly to the saved
  // local file instead of waiting for the network again.
  if (
    BITMAP_PATH.test(normalized) &&
    remote !== path &&
    Date.now() >= (retryAfter.get(normalized) ?? 0)
  )
    void cacheRemoteAsset(normalized).catch(() => undefined);
  return remote;
}

export function cacheAsset(path: string, localPath: string) {
  loadCache();
  const normalized = normalizePath(path);
  cachedAssets[normalized] = localPath;
  try {
    uni.setStorageSync(CACHE_KEY, { ...cachedAssets });
  } catch {
    // The in-memory path still prevents another download during this session.
  }
  return localPath;
}

export function preloadCriticalAssets() {
  return Promise.allSettled(CRITICAL_ASSET_PATHS.map((path) => cacheRemoteAsset(path)));
}

export function cacheRemoteAsset(path: string): Promise<string> {
  loadCache();
  const normalized = normalizePath(path);
  const cached = validatedCachedAsset(normalized);
  if (cached) return Promise.resolve(cached);
  const active = pending.get(normalized);
  if (active) return active;

  const operation = downloadAndPersist(normalized)
    .then((result) => {
      retryAfter.delete(normalized);
      return result;
    })
    .catch((error: unknown) => {
      retryAfter.set(normalized, Date.now() + RETRY_DELAY_MS);
      throw error;
    })
    .finally(() => pending.delete(normalized));
  pending.set(normalized, operation);
  return operation;
}

function downloadAndPersist(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    uni.downloadFile({
      url: remoteAssetUrl(path),
      timeout: 15_000,
      success: ({ statusCode, tempFilePath }) => {
        if (statusCode < 200 || statusCode >= 300 || !tempFilePath) {
          reject(new Error(`ASSET_DOWNLOAD_${statusCode}`));
          return;
        }
        uni.saveFile({
          tempFilePath,
          success: ({ savedFilePath }) => resolve(cacheAsset(path, savedFilePath || tempFilePath)),
          // A temporary path is not valid after the process exits. Fall back
          // to the CDN instead of persisting a broken reference.
          fail: () => resolve(remoteAssetUrl(path)),
        });
      },
      fail: reject,
    });
  });
}

export function resetAssetCacheForTests() {
  Object.keys(cachedAssets).forEach((key) => delete cachedAssets[key]);
  pending.clear();
  retryAfter.clear();
  loaded = false;
}

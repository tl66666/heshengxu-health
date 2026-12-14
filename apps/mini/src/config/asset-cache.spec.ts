import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cacheAsset,
  cacheRemoteAsset,
  remoteAssetUrl,
  resetAssetCacheForTests,
  resolveCachedAsset,
} from './asset-cache.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe('persistent remote asset cache', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv('VITE_MINI_ASSET_BASE_URL', '');
    resetAssetCacheForTests();
    vi.stubGlobal('uni', {
      getStorageSync: vi.fn(() => ({})),
      setStorageSync: vi.fn(),
      downloadFile: vi.fn(),
      saveFile: vi.fn(),
    });
  });

  it('falls back to the production CDN before a bitmap is cached', () => {
    expect(resolveCachedAsset('static/illustrations/xuxu-avatar.png')).toBe(
      'https://tl-d2ghzbl1p09ccaae3-1474520495.tcloudbaseapp.com/heban/static/illustrations/xuxu-avatar.png',
    );
    expect(remoteAssetUrl('/static/icons/svg/back.svg')).toBe('/static/icons/svg/back.svg');
    expect(uni.downloadFile).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://tl-d2ghzbl1p09ccaae3-1474520495.tcloudbaseapp.com/heban/static/illustrations/xuxu-avatar.png',
      }),
    );
  });

  it('immediately resolves a cached bitmap to its persistent local path', () => {
    cacheAsset('static/illustrations/xuxu-avatar.png', '_doc/uniapp_save/avatar.png');
    expect(resolveCachedAsset('/static/illustrations/xuxu-avatar.png')).toBe(
      '_doc/uniapp_save/avatar.png',
    );
  });

  it('does not persist a temporary file when the platform cache is unavailable', async () => {
    const downloadFile = vi.fn(
      ({ success }: { success: (value: { statusCode: number; tempFilePath: string }) => void }) =>
        success({ statusCode: 200, tempFilePath: '/tmp/asset.png' }),
    );
    const saveFile = vi.fn(({ fail }: { fail: () => void }) => fail());
    vi.stubGlobal('uni', {
      getStorageSync: vi.fn(() => ({})),
      setStorageSync: vi.fn(),
      downloadFile,
      saveFile,
    });

    const resolved = await import('./asset-cache.js').then(({ cacheRemoteAsset }) =>
      cacheRemoteAsset('static/illustrations/home-hero-morning.png'),
    );
    expect(resolved).toContain('https://tl-d2ghzbl1p09ccaae3-1474520495.tcloudbaseapp.com/heban/');
    expect(uni.setStorageSync).not.toHaveBeenCalled();
  });
});

describe('asset cache recovery', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv('VITE_MINI_ASSET_BASE_URL', '');
    resetAssetCacheForTests();
  });

  it('saves WeChat images through FileSystemManager instead of deprecated saveFile', async () => {
    const saveFile = vi.fn(({ success }) => success({ savedFilePath: 'wxfile://usr/avatar.png' }));
    const legacySaveFile = vi.fn();
    vi.stubGlobal('uni', {
      getStorageSync: () => ({}),
      setStorageSync: vi.fn(),
      getFileSystemManager: () => ({ saveFile }),
      downloadFile: ({ success }: { success: (value: unknown) => void }) =>
        success({ statusCode: 200, tempFilePath: 'wxfile://tmp/avatar.png' }),
      saveFile: legacySaveFile,
    });
    await expect(cacheRemoteAsset('static/illustrations/xuxu-avatar.png')).resolves.toBe(
      'wxfile://usr/avatar.png',
    );
    expect(saveFile).toHaveBeenCalledTimes(1);
    expect(legacySaveFile).not.toHaveBeenCalled();
  });

  it('falls back when native persistence never calls back and ignores a late save', async () => {
    let onSaved: ((value: { savedFilePath: string }) => void) | undefined;
    const setStorageSync = vi.fn();
    vi.stubGlobal('uni', {
      getStorageSync: () => ({}),
      setStorageSync,
      getFileSystemManager: () => ({
        saveFile: ({ success }: { success: typeof onSaved }) => {
          onSaved = success;
        },
      }),
      downloadFile: ({ success }: { success: (value: unknown) => void }) =>
        success({ statusCode: 200, tempFilePath: 'wxfile://tmp/avatar.png' }),
    });
    const path = 'static/illustrations/xuxu-avatar.png';
    const warmed = cacheRemoteAsset(path);
    await vi.advanceTimersByTimeAsync(15000);
    await expect(warmed).resolves.toBe(remoteAssetUrl(path));
    onSaved?.({ savedFilePath: 'wxfile://usr/too-late.png' });
    expect(setStorageSync).not.toHaveBeenCalled();
  });

  it('preserves App saveFile support when its Mini Program file-system shim throws', async () => {
    vi.stubGlobal('uni', {
      getStorageSync: () => ({}),
      setStorageSync: vi.fn(),
      getFileSystemManager: () => {
        throw new Error('not supported on App');
      },
      saveFile: ({ success }: { success: (value: { savedFilePath: string }) => void }) =>
        success({ savedFilePath: '_doc/avatar.png' }),
      downloadFile: ({ success }: { success: (value: unknown) => void }) =>
        success({ statusCode: 200, tempFilePath: '_tmp/avatar.png' }),
    });
    await expect(cacheRemoteAsset('static/illustrations/xuxu-avatar.png')).resolves.toBe(
      '_doc/avatar.png',
    );
  });

  it('discards saved files removed by WeChat and renders the CDN URL again', () => {
    const downloadFile = vi.fn();
    const setStorageSync = vi.fn();
    vi.stubGlobal('uni', {
      getStorageSync: () => ({
        'static/icons/watercolor/water-drop.png': 'wxfile://usr/missing.png',
      }),
      setStorageSync,
      getFileSystemManager: () => ({
        accessSync: () => {
          throw new Error('ENOENT');
        },
      }),
      downloadFile,
    });
    expect(resolveCachedAsset('static/icons/watercolor/water-drop.png')).toBe(
      remoteAssetUrl('static/icons/watercolor/water-drop.png'),
    );
    expect(downloadFile).toHaveBeenCalledTimes(1);
    expect(setStorageSync).toHaveBeenCalledWith('heban.remote-assets.v2', {});
  });

  it('keeps an existing local file without downloading it again', () => {
    const downloadFile = vi.fn();
    vi.stubGlobal('uni', {
      getStorageSync: () => ({
        'static/icons/watercolor/water-drop.png': 'wxfile://usr/valid.png',
      }),
      getFileSystemManager: () => ({ accessSync: vi.fn() }),
      downloadFile,
    });
    expect(resolveCachedAsset('static/icons/watercolor/water-drop.png')).toBe(
      'wxfile://usr/valid.png',
    );
    expect(downloadFile).not.toHaveBeenCalled();
  });

  it('uses the configured HTTPS asset host for both rendering and caching', async () => {
    vi.stubEnv('VITE_MINI_ASSET_BASE_URL', 'https://assets.example.test/heban/');
    vi.resetModules();
    const configuredCache = await import('./asset-cache.js');
    const downloadFile = vi.fn(({ success }) =>
      success({ statusCode: 200, tempFilePath: '/tmp/asset.png' }),
    );
    vi.stubGlobal('uni', {
      getStorageSync: () => ({}),
      downloadFile,
      saveFile: ({ fail }: { fail: () => void }) => fail(),
    });
    expect(configuredCache.remoteAssetUrl('static/icons/watercolor/water-drop.png')).toBe(
      'https://assets.example.test/heban/static/icons/watercolor/water-drop.png',
    );
    await configuredCache.cacheRemoteAsset('static/icons/watercolor/water-drop.png');
    expect(downloadFile).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://assets.example.test/heban/static/icons/watercolor/water-drop.png',
      }),
    );
  });

  it('backs off after a failed background download while keeping the remote image usable', async () => {
    const downloadFile = vi.fn(({ fail }) =>
      fail(new Error('downloadFile:fail domain not configured')),
    );
    vi.stubGlobal('uni', { getStorageSync: () => ({}), downloadFile });
    await expect(cacheRemoteAsset('static/icons/watercolor/water-drop.png')).rejects.toThrow();
    expect(resolveCachedAsset('static/icons/watercolor/water-drop.png')).toBe(
      remoteAssetUrl('static/icons/watercolor/water-drop.png'),
    );
    await Promise.resolve();
    expect(downloadFile).toHaveBeenCalledTimes(1);
  });
});

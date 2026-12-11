import { afterEach, describe, expect, it, vi } from 'vitest';
import { compressRecognitionImage } from './recognition-image.js';

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
describe('recognition image preparation', () => {
  it('falls back to the original when the native compressor never responds', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('uni', { compressImage: vi.fn() });
    const prepared = compressRecognitionImage('camera.jpg');
    await vi.advanceTimersByTimeAsync(8000);
    await expect(prepared).resolves.toBe('camera.jpg');
  });
  it('returns the compressed path and tolerates synchronous native failures', async () => {
    vi.stubGlobal('uni', { compressImage: ({ success }: { success: (result: { tempFilePath: string }) => void }) => success({ tempFilePath: 'small.jpg' }) });
    await expect(compressRecognitionImage('camera.jpg')).resolves.toBe('small.jpg');
    vi.stubGlobal('uni', { compressImage: () => { throw new Error('native failure'); } });
    await expect(compressRecognitionImage('camera.jpg')).resolves.toBe('camera.jpg');
  });
});

/** Native camera compression can omit callbacks on some App runtimes. */
export function compressRecognitionImage(path: string): Promise<string> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => resolve(path), 8000);
    const finish = (result = path) => { clearTimeout(timeout); resolve(result); };
    try {
      if (typeof uni === 'undefined' || !uni.compressImage) { finish(); return; }
      uni.compressImage({
        src: path,
        quality: 68,
        compressedWidth: 1280,
        success: (result) => finish(result.tempFilePath || path),
        fail: () => finish(),
      });
    } catch { finish(); }
  });
}

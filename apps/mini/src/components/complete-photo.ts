export function completePhotoWidth(width: number, height: number, maxWidth = 700, maxHeight = 640) {
  const ratio = width > 0 && height > 0 ? width / height : 1;
  return Math.round(Math.min(maxWidth, maxHeight * ratio));
}

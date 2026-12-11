import { describe, expect, it } from 'vitest';
import { completePhotoWidth } from './complete-photo.js';

describe('complete photo frame', () => {
  it('keeps a portrait photo complete within the height limit without a wide empty frame', () => {
    expect(completePhotoWidth(900, 1600, 700, 640)).toBe(360);
  });
  it('uses the available width for landscape photos without stretching them', () => {
    expect(completePhotoWidth(1600, 900, 700, 640)).toBe(700);
  });
  it('uses a stable width before image dimensions arrive', () => {
    expect(completePhotoWidth(0, 0, 700, 640)).toBe(640);
  });
});

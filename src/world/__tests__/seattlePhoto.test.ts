import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SEATTLE_PHOTO } from '../seattlePhoto.js';

/** Read width/height from the first JPEG SOF marker (C0/C1/C2) in the bytes. */
function jpegDimensions(bytes: Buffer): { width: number; height: number } {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('not a JPEG');
  }
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = bytes[offset + 1];
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      const height = bytes.readUInt16BE(offset + 5);
      const width = bytes.readUInt16BE(offset + 7);
      return { width, height };
    }
    const segmentLength = bytes.readUInt16BE(offset + 2);
    offset += 2 + segmentLength;
  }
  throw new Error('no SOF marker found');
}

describe('seattle photo', () => {
  it('ships the pixelated photograph at the registered asset URL', () => {
    const bytes = readFileSync(resolve(__dirname, '../../../public', SEATTLE_PHOTO.assetUrl));
    expect(bytes.subarray(0, 2)).toEqual(Buffer.from([0xff, 0xd8]));
    expect(bytes.length).toBeGreaterThan(0);
  });

  it('declares the dimensions of the shipped photograph', () => {
    const bytes = readFileSync(resolve(__dirname, '../../../public', SEATTLE_PHOTO.assetUrl));
    expect(bytes).not.toContain(Buffer.from('Exif\u0000\u0000'));
    expect(jpegDimensions(bytes)).toEqual({
      width: SEATTLE_PHOTO.width,
      height: SEATTLE_PHOTO.height,
    });
    expect(SEATTLE_PHOTO.width).toBe(720);
    expect(SEATTLE_PHOTO.height).toBe(1280);
    expect(SEATTLE_PHOTO.width % SEATTLE_PHOTO.pixelBlockSize).toBe(0);
    expect(SEATTLE_PHOTO.height % SEATTLE_PHOTO.pixelBlockSize).toBe(0);
    expect(SEATTLE_PHOTO.pixelGridWidth).toBe(SEATTLE_PHOTO.width / SEATTLE_PHOTO.pixelBlockSize);
    expect(SEATTLE_PHOTO.pixelGridHeight).toBe(SEATTLE_PHOTO.height / SEATTLE_PHOTO.pixelBlockSize);
  });

  it('keeps the texture key and file name wired together', () => {
    expect(SEATTLE_PHOTO.textureKey).toBe('seattle-photo');
    expect(SEATTLE_PHOTO.assetUrl.endsWith(SEATTLE_PHOTO.fileName)).toBe(true);
    expect(SEATTLE_PHOTO.fileName).toBe('IMG_3856.JPG');
    expect(SEATTLE_PHOTO.caption.length).toBeGreaterThan(0);
  });
});

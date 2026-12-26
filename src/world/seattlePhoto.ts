/**
 * The Emerald Sound photograph.
 *
 * A player-supplied photograph (IMG_3856.JPG) incorporated into Seattle as the
 * biome's first-visit postcard. The shipped asset is a 5×5-block pixelated
 * render of the supplied image, re-encoded from pixel data alone so it
 * carries no metadata from the original file (no EXIF). It is never
 * cropped or re-described: the caption below only names features actually
 * visible in the frame — hazy olive fields, mottled russet hills, and one
 * small blue patch of water. What the photographer was aiming at is left to
 * the player.
 */
export const SEATTLE_PHOTO = {
  id: 'seattle-photo',
  /** Phaser texture key used by SnakeScene's preload and popup. */
  textureKey: 'seattle-photo',
  /** URL served from public/, matching the raccoon-popup asset pattern. */
  assetUrl: 'assets/seattle/IMG_3856.JPG',
  fileName: 'IMG_3856.JPG',
  width: 720,
  height: 1280,
  /** Pixelation: each source pixel block is one square in the shipped asset. */
  pixelBlockSize: 5,
  pixelGridWidth: 144,
  pixelGridHeight: 256,
  title: 'Emerald Sound',
  caption:
    'A found photograph, pinned to the first lamppost you pass: hazy olive fields, mottled russet hills, and one small blue patch of water. The photographer has not been found.',
} as const;

import * as Phaser from 'phaser';

export const isWebGL = (scene: Phaser.Scene): boolean => scene.sys.renderer.type === Phaser.WEBGL;

/**
 * Canvas ignores tints, so bake a colored copy of the texture and return its key.
 * `fill` paints a solid silhouette; otherwise the color multiplies the shading.
 */
export function inked(scene: Phaser.Scene, key: string, color: number, fill = false): string {
  if (color === 0xffffff && !fill) return key;
  const id = `${key}~${color.toString(16)}${fill ? 'f' : ''}`;
  if (scene.textures.exists(id)) return id;
  const source = scene.textures.get(key).getSourceImage() as HTMLCanvasElement;
  const texture = scene.textures.createCanvas(id, source.width, source.height);
  if (!texture) return key;
  const ctx = texture.context;
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = fill ? 'source-atop' : 'multiply';
  ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, source.width, source.height);
  // Multiply also colors transparent pixels, so cut back to the original shape.
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(source, 0, 0);
  texture.refresh();
  return id;
}

/** Colors an image made from `key`, on either renderer. */
export function paint(img: Phaser.GameObjects.Image, key: string, color: number, fill = false): Phaser.GameObjects.Image {
  if (isWebGL(img.scene)) {
    return img.setTint(color).setTintMode(fill ? Phaser.TintModes.FILL : Phaser.TintModes.MULTIPLY);
  }
  const wanted = inked(img.scene, key, color, fill);
  if (img.texture.key !== wanted) img.setTexture(wanted);
  return img;
}

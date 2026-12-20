import { RoomLighting, SAMPLES } from '../roomLighting.js';
import Phaser from 'phaser';
import type { AppleSnapshot } from '../../apples/types.js';
import type { Vector2Like } from '../../core/math.js';
import type { ClientRoomSnapshot } from '../../session/GameSnapshot.js';
import { colorToCss, mixColor } from '../colorUtils.js';
import type { ResolvedAtmosphereView } from '../../world/atmosphereTypes.js';
import { createFirstPersonSpatialView } from '../presentation/renderSceneSpatialIndex.js';
import type { WorldRenderScene } from '../presentation/worldRenderScene.js';
import { shouldHideFirstPersonSelfBodyBillboard } from './firstPersonBodyVisibility.js';
import {
  cameraTargetDistance,
  createCameraFromHead,
  interpolateCamera,
} from './firstPersonCamera.js';
import { projectBillboard } from './firstPersonProjection.js';
import { castRay } from './firstPersonRaycaster.js';
import type {
  FirstPersonBillboard,
  FirstPersonCamera,
  FirstPersonMovementPresentationState,
  FirstPersonProjectedBillboard,
  FirstPersonWorldView,
} from './firstPersonTypes.js';

const INTERNAL_WIDTH = 320;
const INTERNAL_HEIGHT = 240;
const FOV_RADIANS = (70 * Math.PI) / 180;
const MAX_DISTANCE = 18;
const NEAR_DISTANCE = 0.2;
const MAX_INTERPOLATED_CAMERA_STEP_DISTANCE = 1.05;

export interface FirstPersonRenderOptions {
  roomSnapshot: ClientRoomSnapshot;
  snakeBody: readonly Vector2Like[];
  direction: Vector2Like;
  apple?: AppleSnapshot | null;
  atmosphere?: ResolvedAtmosphereView;
  dynamicLighting?: boolean;
  renderTimeMs?: number;
  manualStepActive?: boolean;
  presentationScene: WorldRenderScene;
  movement?: FirstPersonMovementPresentationState;
}

export class FirstPersonRenderer {
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly image: Phaser.GameObjects.Image;
  private readonly context: CanvasRenderingContext2D;
  private camera: FirstPersonCamera | null = null;
  private cameraTarget: FirstPersonCamera | null = null;
  private activeOptions: FirstPersonRenderOptions | null = null;
  private readonly wallDepth = new Float32Array(INTERNAL_WIDTH);
  private renderedRoomId: string | null = null;

  private readonly handlePostUpdate = (): void => {
    if (!this.activeOptions) return;
    this.renderFrame(this.activeOptions, this.scene.time.now);
  };

  constructor(private readonly scene: Phaser.Scene) {
    const textureKey = 'first-person:daggerfell-frame';
    const existing = scene.textures.exists(textureKey) ? scene.textures.get(textureKey) : null;
    if (existing instanceof Phaser.Textures.CanvasTexture) {
      this.texture = existing;
    } else {
      const texture = scene.textures.createCanvas(textureKey, INTERNAL_WIDTH, INTERNAL_HEIGHT);
      if (!texture) {
        throw new Error('Unable to create first-person render texture.');
      }
      this.texture = texture;
    }
    this.context = this.texture.getContext();
    this.context.imageSmoothingEnabled = false;
    this.image = scene.add
      .image(0, 0, textureKey)
      .setOrigin(0, 0)
      .setDepth(14)
      .setScrollFactor(0)
      .setVisible(false);

    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.handlePostUpdate);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.handlePostUpdate);
    });
  }

  render(options: FirstPersonRenderOptions): void {
    const head = options.snakeBody[0];
    if (!head) {
      this.hide();
      return;
    }

    this.activeOptions = options;
  }

  hide(): void {
    this.activeOptions = null;
    this.camera = null;
    this.cameraTarget = null;
    this.renderedRoomId = null;
    this.image.setVisible(false);
  }

  private field?: RoomLighting;
  private fieldKey = '';
  private originX = 0;
  private originY = 0;

  private litColor(color: number, x: number, y: number, atmosphere?: ResolvedAtmosphereView) {
    const field = this.field;
    x -= this.originX;
    y -= this.originY;
    if (
      !atmosphere ||
      !field ||
      x < 0 ||
      y < 0 ||
      x * SAMPLES >= field.width ||
      y * SAMPLES >= field.height
    )
      return this.applyAmbient(color, atmosphere);
    const i = 4 * ((y * SAMPLES + 1) * field.width + x * SAMPLES + 1);
    const rgba = field.rgba;
    return mixColor(color, (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2], rgba[i + 3] / 255);
  }

  private renderFrame(options: FirstPersonRenderOptions, renderTimeMs: number): void {
    const head = options.snakeBody[0];
    if (!head) {
      this.hide();
      return;
    }

    const localHead = this.findPresentedSnakeHead(options.presentationScene, head);
    const targetCamera = createCameraFromHead(localHead, options.direction);
    this.camera = this.resolveCamera(
      targetCamera,
      options.roomSnapshot.id,
      Boolean(options.manualStepActive),
      options.movement,
    );
    this.renderedRoomId = options.roomSnapshot.id;
    const room = options.roomSnapshot.room;
    const placement = options.presentationScene.rooms.find((r) => r.id === room.id);
    this.originX = placement?.offsetX ?? 0;
    this.originY = placement?.offsetY ?? 0;
    if (options.dynamicLighting === false) {
      this.field = undefined;
    } else {
      const key =
        room.id +
        '|' +
        room.layout.join('|') +
        JSON.stringify([
          room.vegetation,
          room.ruinDecorations,
          room.goblinCamp?.fires,
          room.ruins?.map((site) => [site.id, site.kind, site.condition]),
        ]);
      if (!this.field || this.fieldKey !== key) {
        this.field = new RoomLighting(room);
        this.fieldKey = key;
      }
      if (options.atmosphere) this.field.update(options.atmosphere, renderTimeMs);
    }
    const world = createFirstPersonSpatialView(options.presentationScene, options.roomSnapshot.id);

    this.context.clearRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);
    this.context.fillStyle = colorToCss(this.applyAmbient(world.skyColor, options.atmosphere));
    this.context.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT / 2);
    this.drawFloor(world, this.camera, options.manualStepActive, options.atmosphere);
    if (options.manualStepActive) {
      this.drawManualStepFloor(renderTimeMs);
    }
    this.drawWalls(world, this.camera, options.atmosphere);
    this.drawBillboards(world, this.camera, options.atmosphere);
    this.drawReticle();
    this.texture.refresh();
    this.image.setDisplaySize(this.scene.scale.width, this.scene.scale.height).setVisible(true);
  }

  private resolveCamera(
    targetCamera: FirstPersonCamera,
    roomId: string,
    snapMovement: boolean,
    movement: FirstPersonMovementPresentationState | undefined,
  ): FirstPersonCamera {
    const roomChanged = this.renderedRoomId !== null && this.renderedRoomId !== roomId;
    if (!this.camera || !this.cameraTarget || roomChanged || snapMovement || !movement) {
      return this.resetCamera(targetCamera);
    }

    const previousCamera = createCameraFromHead(movement.previousHead, movement.previousDirection);
    const currentCamera = createCameraFromHead(movement.currentHead, movement.currentDirection);
    if (
      cameraTargetDistance(previousCamera, currentCamera) > MAX_INTERPOLATED_CAMERA_STEP_DISTANCE
    ) {
      return this.resetCamera(currentCamera);
    }

    this.cameraTarget = { ...currentCamera };
    return interpolateCamera(previousCamera, currentCamera, movement.phase);
  }

  private resetCamera(targetCamera: FirstPersonCamera): FirstPersonCamera {
    this.cameraTarget = { ...targetCamera };
    return { ...targetCamera };
  }

  private drawWalls(
    world: FirstPersonWorldView,
    camera: FirstPersonCamera,
    atmosphere?: ResolvedAtmosphereView,
  ): void {
    for (let column = 0; column < INTERNAL_WIDTH; column += 1) {
      const cameraX = (2 * column) / INTERNAL_WIDTH - 1;
      const rayAngle = camera.yaw + Math.atan(cameraX * Math.tan(FOV_RADIANS / 2));
      const hit = castRay(world, camera, rayAngle, { maxDistance: MAX_DISTANCE });
      const correctedDistance = Math.max(0.0001, hit.distance * Math.cos(rayAngle - camera.yaw));
      this.wallDepth[column] = correctedDistance;
      if (!hit.hit || !hit.material) {
        const fogAmount = Math.max(0.18, 1 - correctedDistance / MAX_DISTANCE);
        this.context.fillStyle = colorToCss(this.applyAmbient(world.fogColor, atmosphere));
        this.context.globalAlpha = 0.28 * fogAmount;
        this.context.fillRect(column, 0, 1, INTERNAL_HEIGHT);
        this.context.globalAlpha = 1;
        continue;
      }

      const wallHeight = Math.min(
        INTERNAL_HEIGHT * 2,
        (INTERNAL_HEIGHT / correctedDistance) * hit.material.wallHeight,
      );
      const top = Math.max(0, INTERNAL_HEIGHT / 2 - wallHeight / 2);
      const shade = hit.side === 'y' ? 0.84 : 1;
      const color = this.applyFog(
        this.scaleColor(
          this.litColor(hit.material.wallColor, hit.mapX, hit.mapY, atmosphere),
          shade,
        ),
        world.fogColor,
        correctedDistance,
        atmosphere,
      );
      this.context.fillStyle = colorToCss(color);
      this.context.fillRect(column, Math.floor(top), 1, Math.ceil(wallHeight));
    }
  }

  private drawFloor(
    world: FirstPersonWorldView,
    camera: FirstPersonCamera,
    manualStepActive: boolean | undefined,
    atmosphere?: ResolvedAtmosphereView,
  ): void {
    const horizon = INTERNAL_HEIGHT / 2;
    const cameraHeight = 0.52;
    const tanHalfFov = Math.tan(FOV_RADIANS / 2);
    for (let y = horizon; y < INTERNAL_HEIGHT; y += 2) {
      const depth = cameraHeight / Math.max(0.01, y / INTERNAL_HEIGHT - 0.5);
      const shade = Math.max(0.32, Math.min(1, 1 - depth / (MAX_DISTANCE * 1.12)));
      let runColor: string | null = null;
      let runStartX = 0;
      for (let x = 0; x < INTERNAL_WIDTH; x += 2) {
        const cameraX = (2 * x) / INTERNAL_WIDTH - 1;
        const rayAngle = camera.yaw + Math.atan(cameraX * tanHalfFov);
        const floorX = Math.floor(camera.x + Math.cos(rayAngle) * depth);
        const floorY = Math.floor(camera.y + Math.sin(rayAngle) * depth);
        const cell = world.getCell(floorX, floorY);
        const baseColor = cell?.floor.color ?? world.floorColor;
        const tinted = this.resolveFloorColor(
          this.litColor(baseColor, floorX, floorY, atmosphere),
          manualStepActive,
        );
        const color = colorToCss(this.scaleColor(tinted, shade));
        if (runColor === null) {
          runColor = color;
          runStartX = x;
        } else if (runColor !== color) {
          this.context.fillStyle = runColor;
          this.context.fillRect(runStartX, y, x - runStartX, 2);
          runColor = color;
          runStartX = x;
        }
      }
      if (runColor !== null) {
        this.context.fillStyle = runColor;
        this.context.fillRect(runStartX, y, INTERNAL_WIDTH - runStartX, 2);
      }
    }
  }

  private drawBillboards(
    world: FirstPersonWorldView,
    camera: FirstPersonCamera,
    atmosphere?: ResolvedAtmosphereView,
  ): void {
    const projected = world
      .getBillboards()
      .filter((billboard) => !this.isImmediateSelfBodyBillboard(billboard))
      .map((billboard) =>
        projectBillboard(billboard, camera, {
          width: INTERNAL_WIDTH,
          height: INTERNAL_HEIGHT,
          fovRadians: FOV_RADIANS,
          nearDistance: NEAR_DISTANCE,
          cameraHeight: 0.52,
        }),
      )
      .filter((billboard): billboard is FirstPersonProjectedBillboard => Boolean(billboard))
      .sort((a, b) => b.distance - a.distance);

    for (const billboard of projected) {
      const start = Math.max(0, Math.floor(billboard.left));
      const end = Math.min(INTERNAL_WIDTH - 1, Math.ceil(billboard.right));
      const tileX = Math.floor(billboard.billboard.x),
        tileY = Math.floor(billboard.billboard.y);
      const light = this.litColor(0xffffff, tileX, tileY, atmosphere);
      const visibility = (((light >> 16) & 255) + ((light >> 8) & 255) + (light & 255)) / 765;
      const color = this.applyFog(
        this.litColor(billboard.billboard.color, tileX, tileY, atmosphere),
        world.fogColor,
        billboard.distance,
        atmosphere,
      );
      const source = this.getTextureSource(billboard.billboard.textureKey);
      if (!source) {
        this.context.fillStyle = colorToCss(color);
      }
      for (let column = start; column <= end; column += 1) {
        if (billboard.distance >= this.wallDepth[column]!) continue;
        const top = Math.max(0, Math.floor(billboard.top));
        const bottom = Math.min(INTERNAL_HEIGHT, Math.ceil(billboard.bottom));
        if (bottom <= top) continue;
        if (source) {
          const u = (column - billboard.left) / Math.max(1, billboard.width);
          const sx = Math.max(0, Math.min(source.width - 1, Math.floor(u * source.width)));
          this.context.globalAlpha =
            visibility * Math.max(0.35, 1 - billboard.distance / (MAX_DISTANCE * 1.3));
          this.context.drawImage(source, sx, 0, 1, source.height, column, top, 1, bottom - top);
          this.context.globalAlpha = 1;
        } else {
          this.context.fillRect(column, top, 1, bottom - top);
        }
      }
      this.drawBillboardBadges(billboard);
    }
  }

  private drawBillboardBadges(billboard: FirstPersonProjectedBillboard): void {
    if (!billboard.billboard.badges?.includes('campaign-button')) {
      return;
    }
    const size = Math.max(3, Math.min(8, Math.floor(billboard.width * 0.16)));
    const x = Math.max(0, Math.floor(billboard.left + billboard.width * 0.18));
    const y = Math.max(0, Math.floor(billboard.bottom - billboard.height * 0.22));
    this.context.fillStyle = '#f8f1c4';
    this.context.fillRect(x, y, size, size);
    this.context.fillStyle = '#2f5fb8';
    this.context.fillRect(x + 1, y + 1, Math.max(1, size - 2), Math.max(1, size - 2));
  }

  private drawReticle(): void {
    const centerX = INTERNAL_WIDTH / 2;
    const centerY = INTERNAL_HEIGHT / 2;
    this.context.strokeStyle = 'rgba(233,238,239,0.72)';
    this.context.lineWidth = 1;
    this.context.beginPath();
    this.context.moveTo(centerX - 5, centerY);
    this.context.lineTo(centerX - 2, centerY);
    this.context.moveTo(centerX + 2, centerY);
    this.context.lineTo(centerX + 5, centerY);
    this.context.moveTo(centerX, centerY - 5);
    this.context.lineTo(centerX, centerY - 2);
    this.context.moveTo(centerX, centerY + 2);
    this.context.lineTo(centerX, centerY + 5);
    this.context.stroke();
  }

  private isImmediateSelfBodyBillboard(billboard: FirstPersonBillboard): boolean {
    return shouldHideFirstPersonSelfBodyBillboard(billboard);
  }

  private drawManualStepFloor(renderTimeMs: number): void {
    const pulse = 0.42 + Math.sin(renderTimeMs / 180) * 0.16;
    this.context.strokeStyle = `rgba(115, 255, 214, ${pulse.toFixed(3)})`;
    this.context.lineWidth = 1;
    for (let y = INTERNAL_HEIGHT / 2 + 20; y < INTERNAL_HEIGHT; y += 18) {
      const spread = (y - INTERNAL_HEIGHT / 2) / (INTERNAL_HEIGHT / 2);
      const halfWidth = INTERNAL_WIDTH * Math.min(0.55, spread * 0.7);
      this.context.beginPath();
      this.context.moveTo(INTERNAL_WIDTH / 2 - halfWidth, y);
      this.context.lineTo(INTERNAL_WIDTH / 2 + halfWidth, y);
      this.context.stroke();
    }
    for (const x of [-0.44, -0.22, 0.22, 0.44]) {
      this.context.beginPath();
      this.context.moveTo(INTERNAL_WIDTH / 2, INTERNAL_HEIGHT / 2);
      this.context.lineTo(INTERNAL_WIDTH / 2 + INTERNAL_WIDTH * x, INTERNAL_HEIGHT);
      this.context.stroke();
    }
  }

  private findPresentedSnakeHead(scene: WorldRenderScene, fallback: Vector2Like): Vector2Like {
    const head = scene.sprites.find(
      (sprite) => sprite.kind === 'snake' && sprite.segmentIndex === 0,
    );
    return head ? { x: head.x - 0.5, y: head.y - 0.5 } : fallback;
  }

  private getTextureSource(
    textureKey: string | undefined,
  ): HTMLCanvasElement | HTMLImageElement | null {
    if (!textureKey || !this.scene.textures.exists(textureKey)) return null;
    const source = this.scene.textures.get(textureKey).getSourceImage();
    return source instanceof HTMLCanvasElement || source instanceof HTMLImageElement
      ? source
      : null;
  }

  private applyAmbient(color: number, atmosphere?: ResolvedAtmosphereView): number {
    const darknessAlpha = atmosphere?.darkness.darknessAlpha;
    if (typeof darknessAlpha !== 'number') return color;
    return this.scaleColor(color, Math.max(0.02, 1 - darknessAlpha));
  }

  private resolveFloorColor(
    color: number,
    manualStepActive: boolean | undefined,
    atmosphere?: ResolvedAtmosphereView,
  ): number {
    const ambient = this.applyAmbient(color, atmosphere);
    return manualStepActive ? mixColor(ambient, 0x43ffd0, 0.18) : ambient;
  }

  private applyFog(
    color: number,
    fogColor: number,
    distance: number,
    atmosphere?: ResolvedAtmosphereView,
  ): number {
    const visibilityScalar = atmosphere?.gameplay.visibilityScalar ?? 1;
    const weatherFog = visibilityScalar < 1 ? (1 - visibilityScalar) * 0.55 : 0;
    const darknessFog = atmosphere?.darkness.darknessAlpha ?? 0;
    const amount = Math.max(
      0,
      Math.min(0.92, distance / MAX_DISTANCE + weatherFog + darknessFog * 0.3),
    );
    return mixColor(color, this.applyAmbient(fogColor, atmosphere), amount);
  }

  private scaleColor(color: number, scale: number): number {
    const r = Math.round(((color >> 16) & 0xff) * scale);
    const g = Math.round(((color >> 8) & 0xff) * scale);
    const b = Math.round((color & 0xff) * scale);
    return (r << 16) | (g << 8) | b;
  }
}

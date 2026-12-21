import Phaser from 'phaser';

/** Callback invoked when the subway ride completes. */
export interface SubwayArrivalData {
  destinationRoomId: string;
  destinationExitX: number;
  destinationExitY: number;
  arrivalFlavor: string;
  displayName?: string;
}

/** Configuration for the subway ride animation. */
export interface SubwayRideConfig {
  journey: {
    stationRoomId: string;
    stationEntranceX: number;
    stationEntranceY: number;
    destinationRoomId: string;
    destinationExitX: number;
    destinationExitY: number;
    transitRooms: string[];
    transitProgress: number;
    startedAtMs: number;
    durationMs: number;
  };
  arrivalFlavor: string;
  destinationRoomId: string;
  destinationExitX: number;
  destinationExitY: number;
  stationRoomId: string;
  destinationCoordinates?: string;
  onArrival: (arrivalData: SubwayArrivalData) => void;
}

/**
 * Runs a subway ride inline within the current scene.
 * A dark tunnel sweep with flickering lights, then the arrival callback.
 */
export function runSubwayRide(scene: Phaser.Scene, config: SubwayRideConfig): void {
  const { width, height } = scene.scale;
  const { arrivalFlavor, destinationRoomId, destinationExitX, destinationExitY } = config;
  const overlay = scene.add
    .rectangle(width / 2, height / 2, width, height, 0x050507)
    .setAlpha(0)
    .setDepth(999)
    .setScrollFactor(0);
  const text = scene.add
    .text(width / 2, height / 2 - 20, '🚇 SUBWAY', {
      fontFamily: 'monospace',
      fontSize: '28px',
      color: '#7ec8ff',
      fontStyle: 'bold',
    })
    .setOrigin(0.5)
    .setDepth(1000)
    .setScrollFactor(0)
    .setAlpha(0);
  const lights = scene.add
    .rectangle(width / 2, height / 2 + 40, width * 0.6, 4, 0x7ec8ff)
    .setDepth(1000)
    .setScrollFactor(0)
    .setAlpha(0);

  const duration = config.journey.durationMs || 3000;
  scene.tweens.add({
    targets: [overlay, text, lights],
    alpha: 1,
    duration: Math.min(500, duration * 0.2),
    ease: 'Sine.easeIn',
  });
  scene.tweens.add({
    targets: lights,
    x: { from: width * 0.2, to: width * 0.8 },
    duration,
    yoyo: true,
    repeat: 2,
    ease: 'Sine.easeInOut',
  });
  scene.time.delayedCall(duration, () => {
    scene.tweens.add({
      targets: [overlay, text, lights],
      alpha: 0,
      duration: 300,
      onComplete: () => {
        overlay.destroy();
        text.destroy();
        lights.destroy();
        config.onArrival({ destinationRoomId, destinationExitX, destinationExitY, arrivalFlavor });
      },
    });
  });
}

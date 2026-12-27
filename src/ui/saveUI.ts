import Phaser from 'phaser';
import type SnakeScene from '../scenes/snakeScene.js';
import { i18n } from '../i18n/i18nManager.js';
import { getPrimaryBindingLabelForDisplay, type InputModeId } from '../input/controlActions.js';
import { formatLastAutosaveLabel } from '../game/autosavePolicy.js';

const SAVE_BUTTON_WIDTH = 110;
const SAVE_BUTTON_HEIGHT = 36;
const SAVE_BUTTON_PADDING = 12;
const SAVE_BUTTON_RADIUS = 8;
const SAVE_GAP = 6;
const SAVE_MARGIN = 16;

const SAVE_COLOR = 0x1a3a2a;
const SAVE_BORDER_COLOR = 0x4da3ff;
const SAVE_HOVER_COLOR = 0x1a4a3a;
const SAVE_HOVER_BORDER = 0x7ec87e;

export class SaveUI {
  private saveButton?: Phaser.GameObjects.Container;
  private saveBg?: Phaser.GameObjects.Rectangle;
  private saveHitArea?: Phaser.GameObjects.Rectangle;
  private saveLabelText?: Phaser.GameObjects.Text;
  private saveLoadButton?: Phaser.GameObjects.Container;
  private saveLoadBg?: Phaser.GameObjects.Rectangle;
  private saveLoadLabelText?: Phaser.GameObjects.Text;
  private seedLabel?: Phaser.GameObjects.Text;
  private currentSeed = '';
  private autosaveLabel?: Phaser.GameObjects.Text;
  private saveFlash?: Phaser.GameObjects.Graphics;
  private scene: SnakeScene;
  private inputMode: InputModeId = 'keyboardMouse';

  constructor(scene: SnakeScene) {
    this.scene = scene;
    this.scene.events.once(Phaser.Scenes.Events.CREATE, this.build.bind(this));
  }

  private build(): void {
    const labelStr = this.getSaveLabel();
    const tempText = this.scene.add.text(0, 0, labelStr, {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#ffffff',
    });
    const textWidth = tempText.width;
    tempText.destroy();

    const buttonWidth = Math.max(SAVE_BUTTON_WIDTH, textWidth + SAVE_BUTTON_PADDING * 2);
    const buttonHeight = SAVE_BUTTON_HEIGHT;

    const x = SAVE_MARGIN;
    const y = this.scene.scale.height - SAVE_MARGIN - buttonHeight;

    // Background rectangle with rounded corners
    const bg = this.scene.add
      .rectangle(0, 0, buttonWidth, buttonHeight, SAVE_COLOR, 0.85)
      .setStrokeStyle(1.5, SAVE_BORDER_COLOR, 0.6)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });

    // "SAVE [key]" label
    const label = this.scene.add
      .text(buttonWidth / 2, buttonHeight / 2, labelStr, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0.5);

    // Interactive layer (invisible, covers the whole button)
    const hitArea = bg
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        bg.setFillStyle(SAVE_HOVER_COLOR, 0.9);
        bg.setStrokeStyle(1.5, SAVE_HOVER_BORDER, 0.9);
        label.setColor('#5dd6a2');
      })
      .on('pointerout', () => {
        bg.setFillStyle(SAVE_COLOR, 0.85);
        bg.setStrokeStyle(1.5, SAVE_BORDER_COLOR, 0.6);
        label.setColor('#ffffff');
      })
      .on('pointerdown', () => this.saveGame());

    const container = this.scene.add.container(x, y, [bg, hitArea, label]).setDepth(40);

    // SAVE/LOAD button: sits next to SAVE and opens the Load Game menu
    // (session list -> retained saves) over the paused game.
    const saveLoadLabelStr = this.getSaveLoadLabel();
    const saveLoadWidth = this.measureLabel(saveLoadLabelStr);
    const saveLoadBg = this.scene.add
      .rectangle(0, 0, saveLoadWidth, buttonHeight, SAVE_COLOR, 0.85)
      .setStrokeStyle(1.5, SAVE_BORDER_COLOR, 0.6)
      .setOrigin(0, 0);
    const saveLoadLabel = this.scene.add
      .text(saveLoadWidth / 2, buttonHeight / 2, saveLoadLabelStr, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0.5);
    const saveLoadHitArea = saveLoadBg
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        saveLoadBg.setFillStyle(SAVE_HOVER_COLOR, 0.9);
        saveLoadBg.setStrokeStyle(1.5, SAVE_HOVER_BORDER, 0.9);
        saveLoadLabel.setColor('#5dd6a2');
      })
      .on('pointerout', () => {
        saveLoadBg.setFillStyle(SAVE_COLOR, 0.85);
        saveLoadBg.setStrokeStyle(1.5, SAVE_BORDER_COLOR, 0.6);
        saveLoadLabel.setColor('#ffffff');
      })
      .on('pointerdown', () => {
        this.scene.openSaveLoadMenuFromGame();
      });

    const saveLoadContainer = this.scene.add
      .container(x + buttonWidth + SAVE_GAP, y, [saveLoadBg, saveLoadHitArea, saveLoadLabel])
      .setDepth(40);

    // Seed metadata sits above the bottom-anchored button so it cannot clip off-screen.
    const seedLabel = this.scene.add
      .text(x, y - SAVE_GAP, 'Seed: ', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#6b7380',
      })
      .setOrigin(0, 1)
      .setDepth(39)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.copySeed());
    const autosaveLabel = this.scene.add
      .text(x, y - SAVE_GAP * 2, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#5dd6a2',
      })
      .setOrigin(0, 1)
      .setDepth(39);

    // Flash graphics for save confirmation
    const flash = this.scene.add.graphics().setDepth(41).setVisible(false);

    this.saveButton = container;
    this.saveBg = bg;
    this.saveHitArea = hitArea;
    this.saveLabelText = label;
    this.saveLoadButton = saveLoadContainer;
    this.saveLoadBg = saveLoadBg;
    this.saveLoadLabelText = saveLoadLabel;
    this.seedLabel = seedLabel;
    this.autosaveLabel = autosaveLabel;
    this.saveFlash = flash;
  }

  private measureLabel(text: string): number {
    const tempText = this.scene.add.text(0, 0, text, {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#ffffff',
    });
    const width = Math.max(SAVE_BUTTON_WIDTH, tempText.width + SAVE_BUTTON_PADDING * 2);
    tempText.destroy();
    return width;
  }

  private async saveGame(): Promise<void> {
    if (this.scene.isMultiplayer) {
      if (await this.scene.saveRemoteCheckpoint()) this.triggerSaveFlash();
      return;
    }
    if (await this.scene.saveGameToSession()) this.triggerSaveFlash();
  }

  save(): void {
    this.saveGame();
  }

  private triggerSaveFlash(): void {
    if (!this.saveFlash || !this.saveButton) return;

    this.saveFlash.clear();
    this.saveFlash.setVisible(true);

    const btnX = this.saveButton!.x;
    const btnY = this.saveButton!.y;
    const flashW = this.saveBg!.width;
    const flashH = this.saveBg!.height;

    // Draw a green glow rectangle around the button. The button's rectangle
    // starts at the container origin (top-left), so the glow wraps
    // (btnX, btnY) .. (btnX + flashW, btnY + flashH).
    this.saveFlash.fillStyle(0x5dd6a2, 0.3);
    this.saveFlash.fillRoundedRect(
      btnX - 4,
      btnY - 4,
      flashW + 8,
      flashH + 8,
      SAVE_BUTTON_RADIUS + 2,
    );

    // Animate the flash fading out
    this.scene.tweens.add({
      targets: this.saveFlash,
      alpha: 0,
      duration: 400,
      ease: 'Power2',
      onComplete: () => {
        this.saveFlash?.setVisible(false);
        this.saveFlash?.clear();
      },
    });
  }

  isVisible(): boolean {
    return true;
  }

  updateVisibility(): void {
    const suppressed =
      !!this.scene.getFlag<boolean>('ui.suppressHud') ||
      !!(this.scene as unknown as { titleVisible: boolean }).titleVisible;
    this.saveLabelText?.setText(this.getSaveLabel());
    this.saveLoadLabelText?.setText(this.getSaveLoadLabel());
    this.saveButton?.setVisible(!suppressed && this.scene.canManageWorld);
    this.saveHitArea?.setInteractive(!suppressed && this.scene.canManageWorld);
    this.saveLoadButton?.setVisible(!suppressed && this.scene.canManageWorld);
    this.saveLoadBg?.setInteractive(!suppressed && this.scene.canManageWorld);
    this.seedLabel?.setVisible(!suppressed);
    this.autosaveLabel?.setText(
      formatLastAutosaveLabel(this.scene.getLastAutosaveAt(), Date.now()),
    );
    this.autosaveLabel?.setVisible(!suppressed && Boolean(this.autosaveLabel.text));
  }

  setSeed(seed: string): void {
    this.currentSeed = seed;
    this.seedLabel?.setText(`Seed: ${seed} · click to copy`);
  }

  private copySeed(): void {
    if (!this.currentSeed || !navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(this.currentSeed).catch(() => undefined);
  }

  setInputMode(mode: InputModeId): void {
    this.inputMode = mode;
    this.saveLabelText?.setText(this.getSaveLabel());
  }

  private getSaveLabel(): string {
    return `${i18n.getFeatureString('saveButton') ?? 'SAVE'} [${getPrimaryBindingLabelForDisplay('save.quick', this.inputMode)}]`;
  }

  private getSaveLoadLabel(): string {
    return i18n.getFeatureString('saveLoadButton') ?? 'SAVE/LOAD';
  }
}

export default SaveUI;

import Phaser from 'phaser';
import type SnakeScene from '../scenes/snakeScene.js';
import { i18n } from '../i18n/i18nManager.js';
import {
  saveManagerV2,
  type GameSaveData,
  type SessionInfo,
  type SaveKind,
} from '../game/saveManagerV2.js';
import type { ControllerNavCommand } from '../input/controllerNavigation.js';
import { keyboardEventToNavCommand } from '../input/navigationCommands.js';
import { serializeSaveExport, type SaveExportFile } from '../game/saveExportImport.js';

type SaveMetadata = Pick<GameSaveData, 'score'>;
type SaveEntry<Data extends SaveMetadata> = { timestamp: number; kind?: SaveKind; data: Data };
export type LoadGameHandler<Data extends SaveMetadata> = (sessionId: string, data: Data) => void;
export type SaveLoadBackend<Data extends SaveMetadata> = Pick<
  typeof saveManagerV2,
  'listSessions' | 'deleteSession' | 'deleteSave' | 'deleteSessions' | 'deleteSaves'
> & {
  listSessionSaves(sessionId: string): Promise<SaveEntry<Data>[]>;
  renameSession?(sessionId: string, name: string): Promise<void>;
  setSessionStarred?(sessionId: string, starred: boolean): Promise<void>;
  loadLatestSave?(sessionId: string): Promise<Data | null>;
  exportLatestSave?(sessionId: string): Promise<SaveExportFile | null>;
  importSave?(text: string): Promise<{ sessionId: string; data: Data }>;
  getStorageSizeBytes?(): number | undefined;
};

interface EntryBox {
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Rectangle;
  check: Phaser.GameObjects.Text;
  key: string;
}

/**
 * Two-level Load Game menu. The top level lists every save session
 * (one per unique game run); opening a session shows its retained
 * saves newest first, any of which may be loaded. Continue loads the newest directly.
 *
 * Entries can be multi-selected (click the body, or left/right with a
 * controller) and bulk-deleted via the "Delete Selected (n)" button.
 * Individual checkpoint deletion and whole-run management live in Details.
 */
export class SaveLoadMenu<Data extends SaveMetadata = GameSaveData> {
  private container?: Phaser.GameObjects.Container;
  private background?: Phaser.GameObjects.Rectangle;
  private titleText?: Phaser.GameObjects.Text;
  private sectionTitle?: Phaser.GameObjects.Text;
  private storageText?: Phaser.GameObjects.Text;
  private statusText?: Phaser.GameObjects.Text;
  private detailActions?: Phaser.GameObjects.Container;
  private renameDialog?: HTMLDialogElement;
  private busy = false;
  private emptyText?: Phaser.GameObjects.Text;
  private scrollContainer?: Phaser.GameObjects.Container;
  private scrollMask?: Phaser.Display.Masks.GeometryMask;
  private scrollbarGraphics?: Phaser.GameObjects.Graphics;
  private backText?: Phaser.GameObjects.Text;
  private deleteSelectedText?: Phaser.GameObjects.Text;
  private entryBoxes: EntryBox[] = [];
  private confirmOverlay?: Phaser.GameObjects.Container;
  private confirmYes?: Phaser.GameObjects.Text;
  private confirmNo?: Phaser.GameObjects.Text;
  private pendingConfirmationAction?: () => void;
  private onBack?: () => void;
  private scrollY = 0;
  private contentHeight = 0;
  private viewportHeight = 0;
  private scrollInput?: Phaser.GameObjects.Rectangle;
  private readonly width = 520;
  private readonly entryHeight = 82;
  private get headerHeight(): number {
    return this.view === 'saves' ? 154 : 90;
  }
  private readonly footerHeight = 44;
  private view: 'sessions' | 'saves' = 'sessions';
  private sessions: SessionInfo[] = [];
  private activeSessionId: string | null = null;
  private activeSessionInfo(): SessionInfo | undefined {
    return this.sessions.find((run) => run.sessionId === this.activeSessionId);
  }
  private saveEntries: SaveEntry<Data>[] = [];
  private currentOnLoad?: LoadGameHandler<Data>;
  private controllerLoadActions: Array<() => void> = [];
  private controllerDeleteActions: Array<() => void> = [];
  private selectedEntryIndex = 0;
  private controllerMode = false;
  private confirmSelection: 'yes' | 'no' = 'no';
  /** Keys of the entries picked for bulk delete (session IDs or save timestamps). */
  private selectedKeys = new Set<string>();

  constructor(
    private readonly scene: SnakeScene,
    private readonly backend: SaveLoadBackend<Data>,
  ) {
    this.build();
    this.scene.scale.on('resize', this.handleResize, this);
    this.scene.input.on('wheel', this.handleWheel, this);
  }

  async show(onLoad: LoadGameHandler<Data>, onBack?: () => void): Promise<void> {
    this.onBack = onBack;
    this.currentOnLoad = onLoad;
    this.scene.setChoicePopupVisible(true);
    this.view = 'sessions';
    this.activeSessionId = null;
    this.selectedKeys.clear();
    this.scrollY = 0;
    this.selectedEntryIndex = 0;
    this.sessions = await this.backend.listSessions();
    if (!this.container) return;
    this.titleText?.setText(i18n.getFeatureString('loadGameMenuTitle') || 'Load Game');
    this.buildEntries();
    this.layoutPopup();
    this.container?.setVisible(true);
    this.refreshControllerSelection();
  }

  hide(): void {
    this.renameDialog?.close();
    this.renameDialog?.remove();
    this.renameDialog = undefined;
    this.confirmOverlay?.destroy();
    this.confirmOverlay = undefined;
    this.container?.setVisible(false);
    this.scene.setChoicePopupVisible(false);
    this.scrollY = 0;
    this.onBack = undefined;
    this.currentOnLoad = undefined;
    this.activeSessionId = null;
    this.view = 'sessions';
    this.selectedKeys.clear();
    if (this.scrollMask) {
      this.scrollContainer?.clearMask();
      this.scrollMask.geometryMask.destroy();
      this.scrollMask.destroy();
      this.scrollMask = undefined;
    }
    this.pendingConfirmationAction = undefined;
    for (const entry of this.entryBoxes) entry.container.destroy();
    this.entryBoxes = [];
    this.controllerLoadActions = [];
    this.controllerDeleteActions = [];
  }

  setDepth(depth: number): void {
    this.container?.setDepth(depth);
  }

  isVisible(): boolean {
    return Boolean(this.container?.visible);
  }

  setControllerMode(active: boolean): void {
    this.controllerMode = active;
    this.refreshControllerSelection();
  }

  /**
   * Keyboard equivalent of handleControllerCommand. Returns false while the
   * native rename dialog is open so its text field (and IME) keeps keys.
   */
  handleKeyboardEvent(event: KeyboardEvent): boolean {
    if (!this.isVisible() || this.renameDialog) return false;
    const command = keyboardEventToNavCommand(event);
    if (!command) return false;
    return this.handleControllerCommand(command);
  }

  handleControllerCommand(command: ControllerNavCommand): boolean {
    if (!this.isVisible()) return false;
    if (this.renameDialog) {
      if (command === 'cancel' || command === 'menu') this.renameDialog.close();
      return true;
    }
    if (this.busy) return true;
    if (this.confirmOverlay) {
      if (command === 'left' || command === 'right') {
        this.confirmSelection = this.confirmSelection === 'yes' ? 'no' : 'yes';
        this.refreshConfirmSelection();
        return true;
      }
      if (command === 'confirm') {
        (this.confirmSelection === 'yes' ? this.confirmYes : this.confirmNo)?.emit('pointerdown');
        return true;
      }
      if (command === 'cancel') {
        this.confirmNo?.emit('pointerdown');
        return true;
      }
      return true;
    }
    if (command === 'up') {
      this.moveControllerSelection(-1);
      return true;
    }
    if (command === 'down') {
      this.moveControllerSelection(1);
      return true;
    }
    if (command === 'left' || command === 'right') {
      // Horizontal buttons toggle the multi-select state of the
      // highlighted entry (the list is one-dimensional, so there is no
      // horizontal movement to fall back on).
      const entry = this.entryBoxes[this.selectedEntryIndex];
      if (entry) {
        this.toggleSelection(entry.key);
      }
      return true;
    }
    if (command === 'scrollUp') {
      this.scrollBy(-56);
      return true;
    }
    if (command === 'scrollDown') {
      this.scrollBy(56);
      return true;
    }
    if (command === 'confirm') {
      this.controllerLoadActions[this.selectedEntryIndex]?.();
      return true;
    }
    if (command === 'map' && this.backend.setSessionStarred) {
      const run =
        this.view === 'sessions'
          ? this.sessions[this.selectedEntryIndex]
          : this.activeSessionInfo();
      if (run) void this.toggleStar(run);
      return true;
    }
    if (this.view === 'saves' && command === 'primaryTabPrevious' && this.backend.renameSession) {
      const run = this.activeSessionInfo();
      if (run) this.renameRun(run);
      return true;
    }
    if (this.view === 'saves' && command === 'primaryTabNext') {
      const run = this.activeSessionInfo();
      if (run) this.confirmDeleteRun(run);
      return true;
    }
    if (command === 'primary') {
      if (this.selectedKeys.size > 0) {
        void this.deleteSelected();
      } else {
        this.controllerDeleteActions[this.selectedEntryIndex]?.();
      }
      return true;
    }
    if (command === 'cancel' || command === 'menu') {
      this.handleBack();
      return true;
    }
    return false;
  }

  /** Back button / cancel: step out of the saves view first, then exit. */
  private handleBack(): void {
    if (this.busy || this.confirmOverlay || this.renameDialog) return;
    if (this.view === 'saves') {
      this.view = 'sessions';
      this.activeSessionId = null;
      this.scrollY = 0;
      this.selectedEntryIndex = 0;
      this.selectedKeys.clear();
      this.titleText?.setText(i18n.getFeatureString('loadGameMenuTitle') || 'Load Game');
      this.buildEntries();
      this.layoutPopup();
    } else {
      const onBack = this.onBack;
      this.hide();
      onBack?.();
    }
  }

  private async openSession(sessionId: string): Promise<void> {
    const saves = await this.backend.listSessionSaves(sessionId);
    if (!this.isVisible()) return;
    if (saves.length === 0) {
      this.sessions = await this.backend.listSessions();
      await this.refreshView();
      this.statusText?.setText('Run is no longer available.');
      return;
    }
    this.view = 'saves';
    this.activeSessionId = sessionId;
    this.selectedKeys.clear();
    this.saveEntries = saves;
    this.scrollY = 0;
    this.selectedEntryIndex = 0;
    this.titleText?.setText(i18n.getFeatureString('sessionSavesTitle') || 'Saves');
    this.buildEntries();
    this.layoutPopup();
  }

  private buildEntries(): void {
    for (const entry of this.entryBoxes) entry.container.destroy();
    this.entryBoxes = [];
    this.controllerLoadActions = [];
    this.controllerDeleteActions = [];

    const scrollX = 16;
    const buttonWidth = 64;
    const buttonHeight = 24;
    const buttonGap = 8;
    const padding = 8;
    const totalEntryHeight = this.entryHeight + 6;

    if (!this.scrollContainer) return;

    let y = 4;
    this.emptyText?.setVisible(false);
    this.statusText?.setText('');
    if (this.emptyText && !this.emptyText.scene) {
      this.scrollContainer?.add(this.emptyText);
    }

    if (this.view === 'sessions') {
      this.sectionTitle?.setVisible(true);
      if (this.sessions.length === 0) {
        this.showEmpty(i18n.getFeatureString('noSaves') || 'No save files found.');
      }
      for (const session of this.sessions) {
        const name = this.runName(session);
        const label = [
          this.ellipsize(name, 30),
          `Saved ${this.shortTimestamp(session.lastSavedAt)} · ${session.saveCount} saves`,
          `${session.latestScore === undefined ? '' : `Score ${session.latestScore.toLocaleString()}`}${session.starred ? ' · Protected' : ''}`,
        ]
          .filter(Boolean)
          .join('\n');
        const action = this.sessionEntryActions(session);
        const entryBox = this.createEntryBox(
          label,
          session.sessionId,
          buttonWidth,
          buttonHeight,
          buttonGap,
          padding,
          action,
          session,
        );
        this.placeEntry(entryBox, scrollX, y);
        this.controllerLoadActions.push(action.load);
        this.controllerDeleteActions.push(action.delete);
        y += totalEntryHeight;
      }
    } else {
      this.sectionTitle?.setVisible(true);
      if (this.saveEntries.length === 0) {
        this.showEmpty(i18n.getFeatureString('noSaves') || 'No save files found.');
      }
      const newest = [...this.saveEntries].sort((a, b) => b.timestamp - a.timestamp);
      for (const entry of newest) {
        const latest = entry.timestamp === newest[0]?.timestamp;
        const label =
          saveManagerV2.getSaveLabel(entry.timestamp, entry.data.score, entry.kind) +
          (latest ? ` · Latest${this.activeSessionInfo()?.starred ? ' ★' : ''}` : '');
        const key = String(entry.timestamp);
        const action = this.saveEntryActions(entry);
        const entryBox = this.createEntryBox(
          label,
          key,
          buttonWidth,
          buttonHeight,
          buttonGap,
          padding,
          action,
        );
        this.placeEntry(entryBox, scrollX, y);
        this.controllerLoadActions.push(action.load);
        this.controllerDeleteActions.push(action.delete);
        y += totalEntryHeight;
      }
    }

    this.contentHeight = this.entryBoxes.length === 0 ? 40 : Math.max(0, y + 4);
    this.selectedEntryIndex = Phaser.Math.Clamp(
      this.selectedEntryIndex,
      0,
      Math.max(0, this.entryBoxes.length - 1),
    );
    this.applySelectionVisuals();
    this.updateDeleteSelectedButton();
    this.refreshControllerSelection();
  }

  private runName(run: SessionInfo): string {
    return run.name || `Run · ${this.shortTimestamp(run.createdAt)}`;
  }

  private shortTimestamp(timestamp: number): string {
    return new Date(timestamp).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  private ellipsize(value: string, limit: number): string {
    return value.length > limit ? value.slice(0, limit - 1) + '…' : value;
  }

  private async perform(action: () => Promise<void>): Promise<void> {
    if (this.busy || this.confirmOverlay || this.renameDialog) return;
    this.busy = true;
    try {
      await action();
    } catch (error) {
      console.warn('[SaveLoadMenu]', error);
      if (this.isVisible())
        this.statusText?.setText('Could not complete action. Try again or free storage.');
    } finally {
      this.busy = false;
    }
  }

  private async continueRun(run: SessionInfo): Promise<void> {
    await this.perform(async () => {
      const data = this.backend.loadLatestSave
        ? await this.backend.loadLatestSave(run.sessionId)
        : [...(await this.backend.listSessionSaves(run.sessionId))].sort(
            (a, b) => b.timestamp - a.timestamp,
          )[0]?.data;
      if (!this.isVisible()) return;
      if (!data) {
        this.sessions = await this.backend.listSessions();
        await this.refreshView();
        this.statusText?.setText('Run is no longer available.');
        return;
      }
      this.loadCheckpoint(run.sessionId, data);
    });
  }

  private loadCheckpoint(sessionId: string, data: Data): void {
    const load = () => this.currentOnLoad?.(sessionId, data);
    if (this.scene.isMultiplayer) {
      this.showConfirmation(
        'Load this shared world checkpoint? Terrain and world progress will rewind. Attached guests keep their characters; current activities end.',
        async () => {
          load();
        },
      );
    } else load();
  }

  private async toggleStar(run: SessionInfo): Promise<void> {
    await this.perform(async () => {
      if (!this.backend.setSessionStarred) return;
      // Re-read the persisted value so rapid toggles never use stale rows.
      const fresh = (await this.backend.listSessions()).find(
        (item) => item.sessionId === run.sessionId,
      );
      if (!fresh) throw new Error('Run is no longer available.');
      await this.backend.setSessionStarred(run.sessionId, !fresh.starred);
      this.sessions = await this.backend.listSessions();
      if (this.isVisible()) await this.refreshView();
    });
  }

  private confirmDeleteRun(run: SessionInfo): void {
    this.showConfirmation(
      run.starred
        ? 'Delete this protected run and all checkpoints?'
        : 'Delete this run and all checkpoints?',
      () => this.deleteSession(run.sessionId),
    );
  }

  private renameRun(run: SessionInfo): void {
    if (!this.backend.renameSession || this.renameDialog || this.confirmOverlay || this.busy)
      return;
    const commit = (value: string) =>
      void this.perform(async () => {
        await this.backend.renameSession?.(run.sessionId, value);
        this.sessions = await this.backend.listSessions();
        if (this.isVisible()) await this.refreshView();
      });
    // Use a native accessible text field for keyboard/IME/mobile input, without
    // registering a second game keyboard handler or writing another save layer.
    const dialog = document.createElement('dialog');
    if (typeof dialog.showModal !== 'function') {
      const name = window.prompt('Rename run (blank restores the default)', run.name ?? '');
      if (name !== null) commit(name);
      return;
    }
    dialog.setAttribute('aria-label', 'Rename run');
    Object.assign(dialog.style, {
      color: '#e8f0f8',
      background: '#0a1622',
      border: '2px solid #4da3ff',
      padding: '24px',
      fontFamily: 'monospace',
      width: 'min(440px, 80vw)',
      maxWidth: '100%',
    });
    const form = document.createElement('form');
    form.method = 'dialog';
    const label = document.createElement('label');
    label.textContent = 'Run name (blank restores default)';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 40;
    input.value = run.name ?? '';
    Object.assign(input.style, {
      display: 'block',
      width: '100%',
      boxSizing: 'border-box',
      margin: '14px 0',
      padding: '10px',
      background: '#132636',
      color: '#e8f0f8',
      border: '1px solid #4da3ff',
      font: 'inherit',
    });
    label.append(input);
    const save = document.createElement('button');
    save.type = 'submit';
    save.value = 'save';
    save.textContent = 'Save name';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = 'Cancel';
    cancel.addEventListener('click', () => dialog.close());
    Object.assign(save.style, {
      background: '#205c42',
      color: '#b2f2ce',
      padding: '8px 12px',
      marginRight: '12px',
    });
    Object.assign(cancel.style, { background: '#243747', color: '#e8f0f8', padding: '8px 12px' });
    form.append(label, save, cancel);
    dialog.append(form);
    dialog.addEventListener('keydown', (event) => event.stopPropagation());
    dialog.addEventListener('keyup', (event) => event.stopPropagation());
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      dialog.close('save');
    });
    dialog.addEventListener(
      'close',
      () => {
        const name = input.value,
          confirmed = dialog.returnValue === 'save';
        dialog.remove();
        if (this.renameDialog === dialog) this.renameDialog = undefined;
        if (confirmed && this.isVisible()) commit(name);
      },
      { once: true },
    );
    document.body.append(dialog);
    this.renameDialog = dialog;
    dialog.showModal();
    input.focus();
    input.select();
  }

  /** Confirm continues; primary opens history (or deletes selected runs). */
  private sessionEntryActions(session: SessionInfo): { load: () => void; delete: () => void } {
    return {
      load: () => void this.continueRun(session),
      delete: () => {
        if (!this.busy) void this.perform(() => this.openSession(session.sessionId));
      },
    };
  }

  /** Button + controller actions shared by the saves view. */
  private saveEntryActions(entry: SaveEntry<Data>): {
    load: () => void;
    delete: () => void;
  } {
    const message = i18n.getFeatureString('confirmDelete') || 'Delete this save?';
    return {
      load: () => {
        if (this.activeSessionId && !this.busy && !this.confirmOverlay && !this.renameDialog)
          this.loadCheckpoint(this.activeSessionId, entry.data);
      },
      delete: () => {
        const id = this.activeSessionId;
        if (id && !this.busy)
          this.showConfirmation(message, () => this.deleteSave(id, entry.timestamp));
      },
    };
  }

  private placeEntry(entry: EntryBox, x: number, y: number): void {
    entry.container.setPosition(x, y);
    this.scrollContainer?.add(entry.container);
    this.entryBoxes.push(entry);
  }

  private showEmpty(message: string): void {
    if (!this.emptyText) return;
    this.emptyText.setText(message).setPosition(16, 16).setVisible(true);
  }

  private async deleteSession(sessionId: string): Promise<void> {
    await this.backend.deleteSession(sessionId);
    this.selectedKeys.delete(sessionId);
    if (this.activeSessionId === sessionId) {
      this.view = 'sessions';
      this.activeSessionId = null;
      this.selectedKeys.clear();
      this.scrollY = 0;
      this.selectedEntryIndex = 0;
    }
    this.sessions = await this.backend.listSessions();
    await this.refreshView();
  }

  private async deleteSave(sessionId: string, timestamp: number): Promise<void> {
    await this.backend.deleteSave(sessionId, timestamp);
    this.selectedKeys.delete(String(timestamp));
    this.saveEntries = await this.backend.listSessionSaves(sessionId);
    await this.refreshView();
  }

  /** Bulk-delete everything the player has selected, with a confirm. */
  private deleteSelected(): void {
    const count = this.selectedKeys.size;
    if (count === 0) return;
    const template =
      this.view === 'sessions'
        ? i18n.getFeatureString('confirmDeleteSelectedSessions') ||
          'Delete {count} sessions and all of their saves?'
        : i18n.getFeatureString('confirmDeleteSelectedSaves') || 'Delete {count} saves?';
    this.showConfirmation(template.replace('{count}', String(count)), async () => {
      if (this.view === 'sessions') {
        await this.backend.deleteSessions([...this.selectedKeys]);
        this.sessions = await this.backend.listSessions();
      } else if (this.activeSessionId) {
        await this.backend.deleteSaves(this.activeSessionId, [...this.selectedKeys].map(Number));
        this.saveEntries = await this.backend.listSessionSaves(this.activeSessionId);
      }
      this.selectedKeys.clear();
      await this.refreshView();
    });
  }

  private async refreshView(): Promise<void> {
    if (this.view === 'saves' && this.activeSessionId) {
      const sessions = await this.backend.listSessions();
      this.sessions = sessions;
      if (!sessions.some((run) => run.sessionId === this.activeSessionId)) {
        this.view = 'sessions';
        this.activeSessionId = null;
        this.selectedKeys.clear();
        this.scrollY = 0;
        this.selectedEntryIndex = 0;
      }
    }
    this.titleText?.setText(
      this.view === 'saves'
        ? i18n.getFeatureString('sessionSavesTitle') || 'Saves'
        : i18n.getFeatureString('loadGameMenuTitle') || 'Load Game',
    );
    this.buildEntries();
    this.layoutPopup();
  }

  private toggleSelection(key: string): void {
    if (this.busy || this.confirmOverlay || this.renameDialog) return;
    if (this.selectedKeys.has(key)) {
      this.selectedKeys.delete(key);
    } else {
      this.selectedKeys.add(key);
    }
    this.applySelectionVisuals();
    this.updateDeleteSelectedButton();
  }

  private applySelectionVisuals(): void {
    for (const entry of this.entryBoxes) {
      const selected = this.selectedKeys.has(entry.key);
      entry.bg.setStrokeStyle(1, selected ? 0x5dd6a2 : 0x4da3ff, selected ? 0.9 : 0.5);
      entry.check.setVisible(selected);
    }
  }

  private updateDeleteSelectedButton(): void {
    if (!this.deleteSelectedText) return;
    const count = this.selectedKeys.size;
    const button = this.deleteSelectedText;
    button
      .setText(
        count > 0
          ? `${i18n.getFeatureString('deleteSelected') || 'Delete Selected'} (${count})`
          : '',
      )
      .setVisible(count > 0);
    // setInteractive takes a hit-area/config, NOT an enabled boolean.
    // Keep the valid default Text hit area and toggle its enabled state.
    if (count > 0) button.setInteractive({ useHandCursor: true });
    else button.disableInteractive();
  }

  private moveControllerSelection(delta: number): void {
    if (this.entryBoxes.length === 0) return;
    this.selectedEntryIndex =
      (this.selectedEntryIndex + delta + this.entryBoxes.length) % this.entryBoxes.length;
    const entry = this.entryBoxes[this.selectedEntryIndex].container;
    if (entry.y < this.scrollY) this.scrollY = entry.y;
    else if (entry.y + this.entryHeight > this.scrollY + this.viewportHeight) {
      this.scrollY = entry.y + this.entryHeight - this.viewportHeight;
    }
    this.scrollY = Phaser.Math.Clamp(
      this.scrollY,
      0,
      Math.max(0, this.contentHeight - this.viewportHeight),
    );
    this.applyScroll(this.scrollY);
    this.refreshControllerSelection();
  }

  private refreshControllerSelection(): void {
    this.entryBoxes.forEach((entry, index) => {
      const selected = this.controllerMode && index === this.selectedEntryIndex;
      entry.container.setScale(selected ? 1.015 : 1).setAlpha(selected ? 1 : 0.88);
    });
  }

  private createEntryBox(
    label: string,
    key: string,
    buttonWidth: number,
    buttonHeight: number,
    buttonGap: number,
    padding: number,
    actions: { load: () => void; delete: () => void },
    run?: SessionInfo,
  ): EntryBox {
    const loadText =
      this.view === 'sessions' ? 'Continue' : i18n.getFeatureString('load') || 'Load';
    const deleteText = run ? 'Details ›' : i18n.getFeatureString('delete') || 'Delete';

    const entryBoxWidth = this.width - 32;
    const entryBoxHeight = this.entryHeight;
    const actionsWidth = buttonWidth * 2 + buttonGap;
    const checkColumnWidth = run && this.backend.setSessionStarred ? 42 : 18;
    const loadX = run
      ? entryBoxWidth - padding - 70
      : entryBoxWidth - padding - actionsWidth + buttonWidth / 2;
    const deleteX = run ? loadX : entryBoxWidth - padding - buttonWidth / 2;
    const labelX = padding + checkColumnWidth;
    const labelWidth = Math.max(60, loadX - (run ? 70 : buttonWidth / 2) - labelX - padding);

    const check = this.scene.add
      .text(padding, run && this.backend.setSessionStarred ? 12 : entryBoxHeight / 2, '✓', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#5dd6a2',
      })
      .setOrigin(0, 0.5)
      .setVisible(false);

    const labelTxt = this.scene.add
      .text(labelX, entryBoxHeight / 2, label, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#e8f0f8',
        lineSpacing: 3,
        wordWrap: { width: labelWidth },
        align: 'left',
      })
      .setOrigin(0, 0.5);

    const loadBtn = this.scene.add
      .text(0, 0, loadText, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#0a1622',
        backgroundColor: '#1f7a4d',
        padding: { left: 12, right: 12, top: 4, bottom: 4 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => loadBtn.setTint(0x9ad1ff))
      .on('pointerout', () => loadBtn.clearTint())
      .on('pointerdown', () => actions.load());
    loadBtn.setSize(run ? 140 : buttonWidth, buttonHeight);
    loadBtn.displayWidth = run ? 140 : buttonWidth;
    loadBtn.displayHeight = buttonHeight;

    const deleteBtn = this.scene.add
      .text(0, 0, deleteText, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: run ? '#9ad1ff' : '#ff9d9d',
        backgroundColor: run ? '#203747' : '#3a1f1f',
        padding: { left: 12, right: 12, top: 4, bottom: 4 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => deleteBtn.setTint(0xffb0b0))
      .on('pointerout', () => deleteBtn.clearTint())
      .on('pointerdown', () => actions.delete());
    deleteBtn.setSize(run ? 140 : buttonWidth, buttonHeight);
    deleteBtn.displayWidth = run ? 140 : buttonWidth;
    deleteBtn.displayHeight = buttonHeight;

    const bg = this.scene.add
      .rectangle(0, 0, entryBoxWidth, entryBoxHeight, 0x1a2634, 0.55)
      .setStrokeStyle(1, 0x4da3ff, 0.5)
      .setOrigin(0, 0);

    const bgInteractive = this.scene.add
      .rectangle(0, 0, entryBoxWidth, entryBoxHeight, 0x000000, 0)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.toggleSelection(key));

    const btnY = entryBoxHeight / 2;
    loadBtn.setPosition(loadX, run ? 24 : btnY);
    deleteBtn.setPosition(deleteX, run ? 58 : btnY);

    const container = this.scene.add.container(0, 0, [
      bg,
      bgInteractive,
      check,
      labelTxt,
      loadBtn,
      deleteBtn,
    ]);

    if (run && this.backend.setSessionStarred) {
      const star = this.scene.add
        .text(26, btnY, run.starred ? '★' : '☆', {
          fontFamily: 'monospace',
          fontSize: '23px',
          color: run.starred ? '#ffd166' : '#8299ab',
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => void this.toggleStar(run));
      container.add(star);
      if (run.starred) bg.setFillStyle(0x32302a, 0.65);
    }
    return { container, bg, check, key };
  }

  private showConfirmation(message: string, onConfirm: () => Promise<void>): void {
    if (this.confirmOverlay || this.renameDialog) return;
    this.pendingConfirmationAction = () => {
      void this.perform(onConfirm);
    };
    this.confirmSelection = 'no';

    const panelHeight = this.background?.height ?? 260;
    const blocker = this.scene.add
      .rectangle(0, 0, this.width, panelHeight, 0x050b12, 0.72)
      .setOrigin(0.5, 0)
      .setInteractive();
    const offset = Math.max(0, (panelHeight - 132) / 2);
    const overlayBg = this.scene.add
      .rectangle(0, offset, this.width - 16, 132, 0x0a1622, 0.98)
      .setOrigin(0.5, 0)
      .setInteractive()
      .setStrokeStyle(2, 0x4da3ff, 1);

    const confirmTxt = this.scene.add
      .text(0, offset + 48, message, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#e8f0f8',
        wordWrap: { width: this.width - 80 },
        align: 'center',
      })
      .setOrigin(0.5);

    const yesBtn = this.scene.add
      .text(-50, offset + 103, i18n.getFeatureString('popupConfirm') || 'Yes', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#0a1622',
        backgroundColor: '#ff5555',
        padding: { left: 10, right: 10, top: 4, bottom: 4 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => yesBtn.setTint(0xffb0b0))
      .on('pointerout', () => yesBtn.clearTint())
      .on('pointerdown', async () => {
        const action = this.pendingConfirmationAction;
        this.pendingConfirmationAction = undefined;
        this.confirmOverlay?.destroy();
        this.confirmOverlay = undefined;
        if (action) await action();
      });

    const noBtn = this.scene.add
      .text(50, offset + 103, i18n.getFeatureString('popupReject') || 'No', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#c8d0da',
        backgroundColor: '#0a1622',
        padding: { left: 10, right: 10, top: 4, bottom: 4 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => noBtn.setTint(0x9ad1ff))
      .on('pointerout', () => noBtn.clearTint())
      .on('pointerdown', () => {
        this.pendingConfirmationAction = undefined;
        this.confirmOverlay?.destroy();
        this.confirmOverlay = undefined;
      });

    this.confirmYes = yesBtn;
    this.confirmNo = noBtn;

    // The overlay must live inside the menu container: it is shown over the
    // title screen (depth 220) while the menu renders at depth 9999, so a
    // scene-level overlay at a fixed depth would hide underneath the title.
    this.confirmOverlay = this.scene.add.container(0, 0, [
      blocker,
      overlayBg,
      confirmTxt,
      yesBtn,
      noBtn,
    ]);
    this.container?.add(this.confirmOverlay);
    this.refreshConfirmSelection();
  }

  private refreshConfirmSelection(): void {
    const yesSelected = this.confirmSelection === 'yes';
    if (this.confirmYes) {
      this.confirmYes.setBackgroundColor(yesSelected ? '#ff9d9d' : '#ff5555').clearTint();
    }
    if (this.confirmNo) {
      this.confirmNo.setBackgroundColor(yesSelected ? '#0a1622' : '#1a2634').clearTint();
    }
  }

  private build(): void {
    const x = 0;
    const y = 0;
    const height = this.headerHeight + this.footerHeight + 160;

    const background = this.scene.add
      .rectangle(x, y, this.width, height, 0x0a1622, 0.98)
      .setOrigin(0.5, 0)
      .setStrokeStyle(2, 0x4da3ff, 1);

    const titleText = this.scene.add
      .text(0, 26, i18n.getFeatureString('loadGameMenuTitle') || 'Load Game', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#e8f0f8',
        align: 'center',
      })
      .setOrigin(0.5);

    const sectionTitle = this.scene.add
      .text(0, this.headerHeight - 18, i18n.getFeatureString('sessions') || 'Sessions', {
        // Section label lives inside the popup container so it tracks the
        // centered popup position instead of drifting in scene space.

        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#9ad1ff',
      })
      .setOrigin(0.5);

    const storageText = this.scene.add
      .text(244, 52, '', { fontFamily: 'monospace', fontSize: '11px', color: '#a4b7c8' })
      .setOrigin(1, 0.5);
    const statusText = this.scene.add
      .text(0, 75, '', { fontFamily: 'monospace', fontSize: '10px', color: '#ffb0a0' })
      .setOrigin(0.5);
    const detailActions = this.scene.add.container(0, 0);
    const emptyText = this.scene.add
      .text(16, 16, i18n.getFeatureString('noSaves') || 'No save files found.', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#c8d0da',
      })
      .setOrigin(0, 0);

    const scrollContainer = this.scene.add.container(-this.width / 2, 0, [emptyText]);

    const scrollbarGraphics = this.scene.add.graphics();
    scrollbarGraphics.setScrollFactor(0);

    const backText = this.scene.add
      .text(0, height - 20, i18n.getFeatureString('back') || 'Back', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#c8d0da',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => backText.setTint(0x9ad1ff))
      .on('pointerout', () => backText.clearTint())
      .on('pointerdown', () => this.handleBack());

    const deleteSelectedText = this.scene.add
      .text(-120, height - 20, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ff9d9d',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .disableInteractive()
      .on('pointerover', () => deleteSelectedText.setTint(0xffb0b0))
      .on('pointerout', () => deleteSelectedText.clearTint())
      .on('pointerdown', () => this.deleteSelected())
      .setVisible(false);

    const scrollInput = this.scene.add
      .rectangle(0, 0, this.width - 32, 160, 0x000000, 0)
      .setInteractive();

    const container = this.scene.add
      .container(x, y, [
        background,
        titleText,
        sectionTitle,
        storageText,
        statusText,
        detailActions,
        scrollInput,
        scrollContainer,
        scrollbarGraphics,
        deleteSelectedText,
        backText,
      ])
      .setScrollFactor(0)
      .setVisible(false);

    this.container = container;
    this.background = background;
    this.titleText = titleText;
    this.sectionTitle = sectionTitle;
    this.storageText = storageText;
    this.statusText = statusText;
    this.detailActions = detailActions;
    this.emptyText = emptyText;
    this.scrollContainer = scrollContainer;
    this.scrollbarGraphics = scrollbarGraphics;
    this.scrollInput = scrollInput;
    this.backText = backText;
    this.deleteSelectedText = deleteSelectedText;
    this.contentHeight = 0;
    this.layoutPopup();
  }

  private refreshHeader(): void {
    const run = this.activeSessionInfo();
    const details = this.view === 'saves' && Boolean(run);
    this.detailActions?.removeAll(true);
    this.storageText?.setVisible(!details);
    const bytes = this.backend.getStorageSizeBytes?.();
    if (details && run) {
      this.sectionTitle
        ?.setFontSize(12)
        .setOrigin(0, 0)
        .setPosition(-244, 43)
        .setText(
          `${this.ellipsize(this.runName(run), 40)}\nStarted ${saveManagerV2.formatTimestamp(run.createdAt)}\nSeed: ${run.seed ?? 'Unknown'}`,
        )
        .setWordWrapWidth(488);
      const actions: Array<{ label: string; color: string; click: () => void }> = [];
      if (this.backend.setSessionStarred)
        actions.push({
          label: run.starred ? '★ Protected' : '☆ Protect run',
          color: '#ffd166',
          click: () => void this.toggleStar(run),
        });
      if (this.backend.renameSession)
        actions.push({ label: 'Rename', color: '#9ad1ff', click: () => this.renameRun(run) });
      if (this.backend.exportLatestSave)
        actions.push({
          label: 'Export latest',
          color: '#9ad1ff',
          click: () => void this.exportRun(run),
        });
      if (this.backend.importSave)
        actions.push({ label: 'Import…', color: '#9ad1ff', click: () => this.importFromFile() });
      actions.push({
        label: 'Delete run',
        color: '#ff9d9d',
        click: () => this.confirmDeleteRun(run),
      });
      actions.forEach((action, i) => {
        const button = this.scene.add
          .text(-244 + (i + 0.5) * (488 / actions.length), 118, action.label, {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: action.color,
            backgroundColor: '#243747',
            padding: { x: 9, y: 5 },
          })
          .setOrigin(0.5)
          .setInteractive({ useHandCursor: true })
          .on('pointerdown', action.click);
        this.detailActions?.add(button);
      });
    } else {
      this.sectionTitle
        ?.setFontSize(13)
        .setOrigin(0, 0.5)
        .setPosition(-244, 52)
        .setText(
          this.backend.setSessionStarred ? 'Your runs · ★ protects latest' : 'Saved checkpoints',
        );
      // UTF-8 serialized text size, not a percentage of a guessed quota.
      this.storageText?.setText(
        bytes === undefined ? '' : `Local data ~${(bytes / (1024 * 1024)).toFixed(1)} MiB`,
      );
    }
    this.statusText?.setPosition(0, this.headerHeight - 9);
  }

  private async exportRun(run: SessionInfo): Promise<void> {
    if (!this.backend.exportLatestSave) return;
    try {
      const file = await this.backend.exportLatestSave(run.sessionId);
      if (!file) {
        this.statusText?.setText('No save to export for this run.');
        return;
      }
      if (typeof document === 'undefined' || typeof URL === 'undefined') return;
      const url = URL.createObjectURL(
        new Blob([serializeSaveExport(file)], { type: 'application/json' }),
      );
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `snake-save-${run.sessionId}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      this.statusText?.setText('Exported latest save.');
    } catch {
      this.statusText?.setText('Export failed. Try again.');
    }
  }

  private importFromFile(): void {
    if (!this.backend.importSave || typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      void file.text().then(async (text) => {
        try {
          await this.backend.importSave!(text);
          this.statusText?.setText('Imported as a new run.');
          const onLoad = this.currentOnLoad;
          if (onLoad) await this.show(onLoad, this.onBack);
        } catch (error) {
          this.statusText?.setText(error instanceof Error ? error.message : 'Import failed.');
        }
      });
    };
    input.click();
  }

  private handleWheel(
    pointer: Phaser.Input.Pointer,
    _objects: unknown,
    _dx: number,
    dy: number,
  ): void {
    if (!this.container?.visible || this.confirmOverlay || this.renameDialog || this.busy) return;
    const scale = this.container.scaleX;
    const x = (pointer.x - this.container.x) / scale;
    const y = (pointer.y - this.container.y) / scale;
    if (
      Math.abs(x) > this.width / 2 ||
      y < this.headerHeight ||
      y > this.headerHeight + this.viewportHeight
    )
      return;
    this.scrollBy(dy > 0 ? this.entryHeight + 6 : -(this.entryHeight + 6));
  }

  private handleResize(): void {
    if (this.isVisible()) {
      // Rebuild the confirmation's panel-sized hit blocker after resize.
      const wasConfirming = Boolean(this.confirmOverlay);
      if (wasConfirming) {
        this.confirmOverlay?.destroy();
        this.confirmOverlay = undefined;
        this.pendingConfirmationAction = undefined;
      }
      this.layoutPopup();
    }
  }

  private layoutPopup(): void {
    if (!this.background || !this.backText) return;

    // Keep the whole popup on screen, centered on the game viewport.
    const screen = this.scene.scale.gameSize;
    const maxEntries = Math.max(3, Math.min(10, this.entryBoxes.length || 3));
    const listHeight = maxEntries * (this.entryHeight + 6);
    const scale = Math.max(
      0.05,
      Math.min(
        1,
        (screen.width - 20) / this.width,
        (screen.height - 40) / (this.headerHeight + this.footerHeight + this.entryHeight + 12),
      ),
    );
    const popupHeight = Math.min(
      this.headerHeight + listHeight + this.footerHeight,
      (screen.height - 40) / scale,
    );
    const cx = screen.width / 2;
    const cy = Math.max(10, (screen.height - popupHeight * scale) / 2);
    this.container?.setScale(scale).setPosition(cx, cy);
    this.background.setOrigin(0.5, 0);

    this.background.setSize(this.width, popupHeight);
    this.titleText?.setPosition(0, 26);
    this.refreshHeader();

    this.viewportHeight = popupHeight - this.headerHeight - this.footerHeight;
    this.scrollInput?.setPosition(0, this.headerHeight + this.viewportHeight / 2);
    this.scrollInput?.setSize(this.width - 32, this.viewportHeight);
    this.scrollY = Math.max(
      0,
      Math.min(this.scrollY, Math.max(0, this.contentHeight - this.viewportHeight)),
    );
    this.applyScroll(this.scrollY);

    this.backText?.setPosition(215, popupHeight - 20);
    this.deleteSelectedText?.setPosition(-145, popupHeight - 20);

    this.updateMask();
  }

  private updateMask(): void {
    if (!this.scrollContainer) return;
    if (this.scrollMask) {
      this.scrollContainer?.clearMask();
      this.scrollMask.geometryMask.destroy();
      this.scrollMask.destroy();
      this.scrollMask = undefined;
    }

    const geometry = this.scene.add.graphics().setVisible(false);
    geometry.setScrollFactor(0).setPosition(this.container?.x ?? 0, this.container?.y ?? 0);
    geometry.setScale(this.container?.scaleX ?? 1);
    geometry.fillStyle(0xffffff, 1);
    geometry.fillRect(
      -this.width / 2 + 8,
      this.headerHeight,
      this.width - 16,
      Math.max(0, this.viewportHeight),
    );
    this.scrollMask = new Phaser.Display.Masks.GeometryMask(this.scene, geometry);
    this.scrollContainer.setMask(this.scrollMask);
  }

  private scrollBy(delta: number): void {
    if (this.contentHeight <= this.viewportHeight) return;
    const maxScroll = this.contentHeight - this.viewportHeight;
    this.scrollY = Phaser.Math.Clamp(this.scrollY + delta, 0, maxScroll);
    this.applyScroll(this.scrollY);
  }

  private applyScroll(y: number): void {
    if (this.scrollContainer) {
      this.scrollContainer.y = this.headerHeight - y;
    }
    this.layoutScrollbar(y);
    // Masking does not disable Phaser input hit areas. Disable clipped rows.
    for (const entry of this.entryBoxes) {
      const visible =
        entry.container.y >= y && entry.container.y + this.entryHeight <= y + this.viewportHeight;
      for (const child of entry.container.list) {
        if ('input' in child && child.input) child.input.enabled = visible;
      }
    }
  }

  private layoutScrollbar(scrollY: number): void {
    if (!this.scrollbarGraphics || !this.background) return;
    const g = this.scrollbarGraphics;
    g.clear();
    const listTop = this.headerHeight;
    const listBottom = this.background.height - this.footerHeight;
    const listHeight = listBottom - listTop;
    if (this.contentHeight <= this.viewportHeight) {
      g.setVisible(false);
      return;
    }
    g.setVisible(true);
    const trackX = this.width / 2 - 10;
    g.lineStyle(3, 0x4da3ff, 0.4);
    g.lineBetween(trackX, listTop, trackX, listBottom);
    const thumbHeight = Math.min(
      listHeight,
      Math.max(16, (listHeight * this.viewportHeight) / this.contentHeight),
    );
    const thumbTravel = listHeight - thumbHeight;
    const ratio =
      this.contentHeight > 0 ? scrollY / Math.max(1, this.contentHeight - this.viewportHeight) : 0;
    const thumbY = listTop + ratio * thumbTravel;
    g.lineStyle(3, 0x9ad1ff, 0.9);
    g.lineBetween(trackX, thumbY, trackX, thumbY + thumbHeight);
  }

  destroy(): void {
    this.hide();
    if (this.scrollMask) {
      this.scrollContainer?.clearMask();
      this.scrollMask.geometryMask.destroy();
      this.scrollMask.destroy();
      this.scrollMask = undefined;
    }
    this.scene.scale.off('resize', this.handleResize, this);
    this.scene.input.off('wheel', this.handleWheel, this);
    this.scrollInput?.destroy();
    this.emptyText?.destroy();
    this.entryBoxes.forEach((entry) => entry.container.destroy());
    this.container?.destroy();
    this.container = undefined;
  }
}

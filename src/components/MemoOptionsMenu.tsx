import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  ViewStyle,
} from 'react-native';

import { AppSymbol } from '@/src/components/AppSymbol';
import {
  ThemedMenuView,
  type MenuAction,
} from '@/src/components/ThemedMenuView';
import { useVoiceMemosColors } from '@/src/theme/useVoiceMemosColors';

export type MemoOptionsMenuHandlers = {
  onShare: () => void;
  onImportTrack?: () => void;
  onRename: () => void;
  onEditRecording?: () => void;
  onMoveToFolder?: () => void;
  onMergeLayers?: () => void;
  onMuteTracks?: () => void;
  onUnmuteTracks?: () => void;
  onSoloTracks?: () => void;
  onUnsoloTracks?: () => void;
  onLockTracks?: () => void;
  onUnlockTracks?: () => void;
  onToggleTrackAccordion?: () => void;
  onDuplicate: () => void;
  onRefresh?: () => void;
  onRecover?: () => void;
  onDelete: () => void;
};

export type MemoOptionActionFlags = {
  includeRecover?: boolean;
  deleteTitle?: string;
  includeEditRecording?: boolean;
  includeMoveToFolder?: boolean;
  includeShare?: boolean;
  includeImportTrack?: boolean;
  includeMergeLayers?: boolean;
  includeMuteTracks?: boolean;
  includeUnmuteTracks?: boolean;
  includeSoloTracks?: boolean;
  includeUnsoloTracks?: boolean;
  includeLockTracks?: boolean;
  includeUnlockTracks?: boolean;
  includeTrackAccordion?: boolean;
  trackAccordionEnabled?: boolean;
  includeRefresh?: boolean;
};

export type MemoOptionAction = {
  id: string;
  title: string;
  systemImage: string;
  destructive?: boolean;
  toggled?: boolean;
};

export type MemoOptionsMenuProps = MemoOptionsMenuHandlers &
  MemoOptionActionFlags & {
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
    /**
     * Product tour: open the anchored menu.
     * Absolute spotlight tip is used on Android; iOS embeds `tourTip` in the panel Modal.
     */
    tourMenuOpen?: boolean;
    tourTip?: ReactNode;
    onTourMenuDismiss?: () => void;
  };

/** Shared action list for native Menu call sites. */
export function buildMemoOptionActions({
  includeRecover = false,
  deleteTitle = 'Delete',
  includeEditRecording = true,
  includeMoveToFolder = false,
  includeShare = true,
  includeImportTrack = false,
  includeMergeLayers = false,
  includeMuteTracks = false,
  includeUnmuteTracks = false,
  includeSoloTracks = false,
  includeUnsoloTracks = false,
  includeLockTracks = false,
  includeUnlockTracks = false,
  includeTrackAccordion = false,
  trackAccordionEnabled = false,
  includeRefresh = false,
}: MemoOptionActionFlags = {}): MemoOptionAction[] {
  if (includeRecover) {
    return [
      { id: 'recover', title: 'Recover', systemImage: 'arrow.uturn.backward' },
      {
        id: 'delete',
        title: deleteTitle,
        systemImage: 'trash',
        destructive: true,
      },
    ];
  }

  const items: MemoOptionAction[] = [];
  if (includeShare) {
    items.push({ id: 'share', title: 'Export', systemImage: 'square.and.arrow.up' });
  }
  if (includeImportTrack) {
    items.push({
      id: 'importTrack',
      title: 'Import Track',
      systemImage: 'square.and.arrow.down',
    });
  }
  items.push({ id: 'rename', title: 'Rename', systemImage: 'pencil' });
  if (includeEditRecording) {
    items.push({ id: 'editRecording', title: 'Edit Recording', systemImage: 'waveform' });
  }
  if (includeMoveToFolder) {
    items.push({ id: 'moveToFolder', title: 'Move to Folder', systemImage: 'folder' });
  }
  if (includeMergeLayers) {
    items.push({
      id: 'mergeLayers',
      title: 'Merge Layers',
      systemImage: 'square.stack.3d.down.right',
    });
  }
  if (includeMuteTracks) {
    items.push({ id: 'muteTracks', title: 'Mute Tracks', systemImage: 'speaker.slash' });
  }
  if (includeUnmuteTracks) {
    items.push({ id: 'unmuteTracks', title: 'Unmute Tracks', systemImage: 'speaker.wave.2' });
  }
  if (includeSoloTracks) {
    items.push({ id: 'soloTracks', title: 'Solo Tracks', systemImage: 'headphones' });
  }
  if (includeUnsoloTracks) {
    items.push({ id: 'unsoloTracks', title: 'Unsolo Tracks', systemImage: 'headphones' });
  }
  if (includeLockTracks) {
    items.push({ id: 'lockTracks', title: 'Lock Tracks', systemImage: 'lock' });
  }
  if (includeUnlockTracks) {
    items.push({ id: 'unlockTracks', title: 'Unlock Tracks', systemImage: 'lock.open' });
  }
  if (includeTrackAccordion) {
    items.push({
      id: 'toggleTrackAccordion',
      title: trackAccordionEnabled ? 'Expand All Tracks' : 'Collapse Unselected Tracks',
      systemImage: trackAccordionEnabled
        ? 'rectangle.expand.vertical'
        : 'rectangle.compress.vertical',
      toggled: trackAccordionEnabled,
    });
  }
  items.push({ id: 'duplicate', title: 'Duplicate', systemImage: 'plus.square.on.square' });
  if (includeRefresh) {
    items.push({ id: 'refresh', title: 'Refresh', systemImage: 'arrow.clockwise' });
  }
  items.push({
    id: 'delete',
    title: deleteTitle,
    systemImage: 'trash',
    destructive: true,
  });
  return items;
}

export function dispatchMemoOptionAction(id: string, handlers: MemoOptionsMenuHandlers): void {
  switch (id) {
    case 'share':
      handlers.onShare();
      break;
    case 'importTrack':
      handlers.onImportTrack?.();
      break;
    case 'rename':
      handlers.onRename();
      break;
    case 'editRecording':
      handlers.onEditRecording?.();
      break;
    case 'moveToFolder':
      handlers.onMoveToFolder?.();
      break;
    case 'mergeLayers':
      handlers.onMergeLayers?.();
      break;
    case 'muteTracks':
      handlers.onMuteTracks?.();
      break;
    case 'unmuteTracks':
      handlers.onUnmuteTracks?.();
      break;
    case 'soloTracks':
      handlers.onSoloTracks?.();
      break;
    case 'unsoloTracks':
      handlers.onUnsoloTracks?.();
      break;
    case 'lockTracks':
      handlers.onLockTracks?.();
      break;
    case 'unlockTracks':
      handlers.onUnlockTracks?.();
      break;
    case 'toggleTrackAccordion':
      handlers.onToggleTrackAccordion?.();
      break;
    case 'duplicate':
      handlers.onDuplicate();
      break;
    case 'refresh':
      handlers.onRefresh?.();
      break;
    case 'recover':
      handlers.onRecover?.();
      break;
    case 'delete':
      handlers.onDelete();
      break;
    default:
      break;
  }
}

function toMenuActions(items: MemoOptionAction[]): MenuAction[] {
  return items.map((item) => {
    const action: MenuAction = {
      id: item.id,
      title: item.title,
      image: item.systemImage as MenuAction['image'],
      attributes: item.destructive ? { destructive: true } : undefined,
    };
    if (item.toggled != null) {
      action.state = item.toggled ? 'on' : 'off';
    }
    return action;
  });
}

type AnchorRect = { x: number; y: number; width: number; height: number };

const PANEL_WIDTH = 260;
const PANEL_GAP = 6;
const TIP_GAP = 12;

function panelPosition(anchor: AnchorRect): { left: number; top: number } {
  const top = anchor.y + anchor.height + PANEL_GAP;
  let left = Math.min(
    anchor.x,
    Math.max(12, anchor.x + anchor.width - PANEL_WIDTH)
  );
  if (left < 12) {
    left = 12;
  }
  return { left, top };
}

type AnchoredPanelProps = {
  items: MemoOptionAction[];
  anchor: AnchorRect;
  highlight: boolean;
  tip?: ReactNode;
  onSelect: (id: string) => void;
  onDismiss: () => void;
};

function AnchoredOptionsPanel({
  items,
  anchor,
  highlight,
  tip,
  onSelect,
  onDismiss,
}: AnchoredPanelProps) {
  const colors = useVoiceMemosColors();
  const [panelHeight, setPanelHeight] = useState(0);
  const { left, top } = panelPosition(anchor);

  return (
    <Modal
      animationType="none"
      transparent
      visible
      statusBarTranslucent
      onRequestClose={onDismiss}>
      <View pointerEvents="box-none" style={styles.panelRoot}>
        <Pressable
          accessibilityRole="button"
          style={StyleSheet.absoluteFill}
          onPress={onDismiss}
        />
        <View
          pointerEvents="box-none"
          style={[
            highlight ? styles.panelHighlight : styles.panelWrap,
            {
              top: highlight ? top - 8 : top,
              left: highlight ? left - 8 : left,
              ...(highlight ? { borderColor: colors.accent } : null),
            },
          ]}
          onLayout={(event) => {
            setPanelHeight(event.nativeEvent.layout.height);
          }}>
          <View
            style={[
              styles.panel,
              {
                backgroundColor: colors.sheetBackground,
                width: PANEL_WIDTH,
              },
            ]}>
            {items.map((item) => {
              const tint = item.destructive ? colors.recordRed : colors.text;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  style={styles.row}
                  onPress={() => onSelect(item.id)}>
                  <AppSymbol
                    name={item.systemImage as never}
                    size={18}
                    tintColor={tint}
                  />
                  <Text style={[styles.rowLabel, { color: tint }]}>{item.title}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        {tip && panelHeight > 0 ? (
          <View
            pointerEvents="box-none"
            style={[
              styles.tip,
              {
                top: (highlight ? top - 8 : top) + panelHeight + TIP_GAP,
              },
            ]}>
            {tip}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

export function MemoOptionsMenu({
  children,
  includeRecover = false,
  deleteTitle = 'Delete',
  includeEditRecording = true,
  includeMoveToFolder = false,
  includeShare = true,
  includeImportTrack = false,
  includeMergeLayers = false,
  includeMuteTracks = false,
  includeUnmuteTracks = false,
  includeSoloTracks = false,
  includeUnsoloTracks = false,
  includeLockTracks = false,
  includeUnlockTracks = false,
  includeTrackAccordion = false,
  trackAccordionEnabled = false,
  includeRefresh = false,
  onShare,
  onImportTrack,
  onRename,
  onEditRecording,
  onMoveToFolder,
  onMergeLayers,
  onMuteTracks,
  onUnmuteTracks,
  onSoloTracks,
  onUnsoloTracks,
  onLockTracks,
  onUnlockTracks,
  onToggleTrackAccordion,
  onDuplicate,
  onRefresh,
  onRecover,
  onDelete,
  style,
  tourMenuOpen = false,
  tourTip,
  onTourMenuDismiss,
}: MemoOptionsMenuProps) {
  const triggerRef = useRef<View>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);

  const optionFlags = useMemo(
    (): MemoOptionActionFlags => ({
      includeRecover,
      deleteTitle,
      includeEditRecording,
      includeMoveToFolder,
      includeShare,
      includeImportTrack,
      includeMergeLayers,
      includeMuteTracks,
      includeUnmuteTracks,
      includeSoloTracks,
      includeUnsoloTracks,
      includeLockTracks,
      includeUnlockTracks,
      includeTrackAccordion,
      trackAccordionEnabled,
      includeRefresh,
    }),
    [
      deleteTitle,
      includeEditRecording,
      includeLockTracks,
      includeMergeLayers,
      includeMoveToFolder,
      includeMuteTracks,
      includeRecover,
      includeRefresh,
      includeImportTrack,
      includeShare,
      includeSoloTracks,
      includeTrackAccordion,
      includeUnlockTracks,
      includeUnmuteTracks,
      includeUnsoloTracks,
      trackAccordionEnabled,
    ]
  );

  const handlers = useMemo(
    (): MemoOptionsMenuHandlers => ({
      onShare,
      onImportTrack,
      onRename,
      onEditRecording,
      onMoveToFolder,
      onMergeLayers,
      onMuteTracks,
      onUnmuteTracks,
      onSoloTracks,
      onUnsoloTracks,
      onLockTracks,
      onUnlockTracks,
      onToggleTrackAccordion,
      onDuplicate,
      onRefresh,
      onRecover,
      onDelete,
    }),
    [
      onDelete,
      onDuplicate,
      onEditRecording,
      onImportTrack,
      onLockTracks,
      onMergeLayers,
      onMoveToFolder,
      onMuteTracks,
      onRecover,
      onRefresh,
      onRename,
      onShare,
      onSoloTracks,
      onToggleTrackAccordion,
      onUnlockTracks,
      onUnmuteTracks,
      onUnsoloTracks,
    ]
  );

  const optionItems = useMemo(
    () => buildMemoOptionActions(optionFlags),
    [optionFlags]
  );
  const menuActions = useMemo(() => toMenuActions(optionItems), [optionItems]);

  const panelOpen =
    Platform.OS === 'android' ? menuOpen || tourMenuOpen : tourMenuOpen;

  useEffect(() => {
    if (!panelOpen) {
      setAnchor(null);
      return;
    }
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        setAnchor({ x, y, width, height });
      }
    });
  }, [panelOpen]);

  const dismissPanel = () => {
    setMenuOpen(false);
    setAnchor(null);
    if (tourMenuOpen) {
      onTourMenuDismiss?.();
    }
  };

  const handleSelect = (id: string) => {
    dismissPanel();
    dispatchMemoOptionAction(id, handlers);
  };

  const showAnchoredPanel = panelOpen && anchor != null;

  if (Platform.OS === 'android') {
    return (
      <>
        <View ref={triggerRef} collapsable={false} style={style}>
          <Pressable
            accessibilityRole="button"
            hitSlop={4}
            style={styles.androidTrigger}
            onPress={() => setMenuOpen(true)}>
            {children}
          </Pressable>
        </View>
        {showAnchoredPanel ? (
          <AnchoredOptionsPanel
            items={optionItems}
            anchor={anchor}
            highlight={tourMenuOpen}
            tip={tourMenuOpen ? tourTip : null}
            onSelect={handleSelect}
            onDismiss={dismissPanel}
          />
        ) : null}
      </>
    );
  }

  return (
    <>
      <View ref={triggerRef} collapsable={false} style={style}>
        <ThemedMenuView
          actions={menuActions}
          onPressAction={({ nativeEvent }) => {
            dispatchMemoOptionAction(nativeEvent.event, handlers);
          }}>
          {children}
        </ThemedMenuView>
      </View>
      {showAnchoredPanel ? (
        <AnchoredOptionsPanel
          items={optionItems}
          anchor={anchor}
          highlight
          tip={tourTip}
          onSelect={handleSelect}
          onDismiss={dismissPanel}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  androidTrigger: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelRoot: {
    flex: 1,
  },
  panelWrap: {
    position: 'absolute',
  },
  panelHighlight: {
    position: 'absolute',
    borderRadius: 16,
    borderWidth: 2,
    padding: 8,
  },
  panel: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  row: {
    minHeight: 44,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowLabel: {
    fontSize: 16,
  },
  tip: {
    position: 'absolute',
    left: 20,
    right: 20,
  },
});

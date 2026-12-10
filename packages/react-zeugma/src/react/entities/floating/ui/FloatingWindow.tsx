import React, { useCallback, useMemo } from 'react'
import {
  FloatingBounds,
  FloatingHorizontalSide,
  FloatingPlacementMode,
  FloatingVerticalAlign,
  FloatingWindowPatch,
  useZeugmaActions,
  useZeugmaState,
} from '../../../shared'
import {
  DEFAULT_FLOATING_EDGE_SNAP_THRESHOLD,
  DEFAULT_FLOATING_HEIGHT,
  DEFAULT_FLOATING_MIN_HEIGHT,
  DEFAULT_FLOATING_MIN_WIDTH,
  DEFAULT_FLOATING_WIDTH,
} from '../../../../core/floating'
import {
  FloatingWindowContext,
  FloatingWindowContextValue,
  useFloatingDrag,
  useFloatingResize,
} from '../model'
import { FloatingContent } from './FloatingContent'
import { FloatingDragHandle } from './FloatingDragHandle'
import { FloatingResizeHandle } from './FloatingResizeHandle'

export interface FloatingWindowProps {
  /** The tab ID (or window ID) matching a `FloatingWindowState` in `controller.floatingWindows`. */
  id: string
  /** Window contents (typically `<FloatingWindow.DragHandle>`, `<FloatingWindow.Content>`, controls, and `<FloatingWindow.ResizeHandle>`). */
  children: React.ReactNode
  /** Optional placement mode override (`'free'` | `'edge-snap'`). Defaults to `window.placementMode ?? controller.floatingMode`. */
  placementMode?: FloatingPlacementMode
  /** Accessible label for the floating window `<section>`. */
  ariaLabel?: string
  /** Custom CSS class applied to the window `<section>`. */
  className?: string
  /** Custom inline CSS style applied to the window `<section>`. */
  style?: React.CSSProperties
  /** Default width in pixels when expanded (used when `window.width` is not set). */
  defaultWidth?: number
  /** Default height in pixels when expanded (used when `window.height` is not set). */
  defaultHeight?: number
  /** Inset padding in pixels from the floating layer bounds. Overrides `<Zeugma floatingInset />`. */
  inset?: number
}

export const FloatingWindow: React.FC<FloatingWindowProps> & {
  DragHandle: typeof FloatingDragHandle
  Content: typeof FloatingContent
  ResizeHandle: typeof FloatingResizeHandle
} = ({
  id,
  children,
  placementMode: propPlacementMode,
  ariaLabel,
  className,
  style,
  defaultWidth = DEFAULT_FLOATING_WIDTH,
  defaultHeight = DEFAULT_FLOATING_HEIGHT,
  inset: propInset,
}) => {
  const {
    floatingWindows,
    focusedFloatingId,
    floatingMode: globalFloatingMode,
    locked,
    classNames,
    floatingEdgeSnapThreshold = DEFAULT_FLOATING_EDGE_SNAP_THRESHOLD,
    floatingInset = 12,
    floatingBaseZIndex = 40,
    floatingMinWidth = DEFAULT_FLOATING_MIN_WIDTH,
    floatingMinHeight = DEFAULT_FLOATING_MIN_HEIGHT,
  } = useZeugmaState()

  const {
    dockFloatingTab,
    closeFloatingTab,
    focusFloatingWindow,
    updateFloatingWindow,
    toggleFloatingCollapsed,
  } = useZeugmaActions()

  const win = useMemo(
    () => floatingWindows.find((w) => w.tabId === id || w.id === id) ?? null,
    [floatingWindows, id],
  )

  const resolvedMode: FloatingPlacementMode =
    propPlacementMode ?? win?.placementMode ?? globalFloatingMode

  const tabId = win?.tabId ?? id
  const side = win?.side ?? 'right'
  const vertical = win?.vertical ?? 'top'
  const xRatio = win?.xRatio ?? null
  const x = win?.x ?? 24
  const y = win?.y ?? 24
  const isCollapsed = win?.isCollapsed ?? false

  const handleFocus = useCallback(() => {
    focusFloatingWindow(tabId)
  }, [focusFloatingWindow, tabId])

  const handleCommitEdgeSnap = useCallback(
    (next: {
      side: FloatingHorizontalSide
      vertical: FloatingVerticalAlign
      xRatio: number | null
    }) => {
      updateFloatingWindow(tabId, next)
      focusFloatingWindow(tabId)
    },
    [updateFloatingWindow, focusFloatingWindow, tabId],
  )

  const handleCommitFree = useCallback(
    (next: { x: number; y: number }) => {
      updateFloatingWindow(tabId, next)
      focusFloatingWindow(tabId)
    },
    [updateFloatingWindow, focusFloatingWindow, tabId],
  )

  const handleCommitResize = useCallback(
    (bounds: Partial<FloatingBounds>) => {
      updateFloatingWindow(tabId, bounds)
      focusFloatingWindow(tabId)
    },
    [updateFloatingWindow, focusFloatingWindow, tabId],
  )

  const {
    isDragging,
    containerRef,
    dragRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerEnd,
    handleKeyDown,
  } = useFloatingDrag({
    placementMode: resolvedMode,
    side,
    vertical,
    xRatio,
    x,
    y,
    isCollapsed,
    locked,
    edgeSnapThreshold: floatingEdgeSnapThreshold,
    onCommitEdgeSnap: handleCommitEdgeSnap,
    onCommitFree: handleCommitFree,
    onInteract: handleFocus,
  })

  const { isResizing, startResize } = useFloatingResize({
    containerRef,
    dragRef,
    placementMode: resolvedMode,
    locked,
    minWidth: floatingMinWidth,
    minHeight: floatingMinHeight,
    onCommitResize: handleCommitResize,
    onInteract: handleFocus,
  })

  const isFocused = focusedFloatingId === tabId

  const contextValue = useMemo<FloatingWindowContextValue | null>(() => {
    if (!win) return null
    return {
      window: win,
      placementMode: resolvedMode,
      isDragging,
      isResizing,
      isFocused,
      isCollapsed,
      locked,
      dock: (targetPaneId?: string) => dockFloatingTab(tabId, targetPaneId),
      close: () => closeFloatingTab(tabId),
      focus: handleFocus,
      toggleCollapsed: () => toggleFloatingCollapsed(tabId),
      update: (patch: FloatingWindowPatch) => updateFloatingWindow(tabId, patch),
      handleKeyDown,
      startResize,
    }
  }, [
    win,
    resolvedMode,
    isDragging,
    isResizing,
    isFocused,
    isCollapsed,
    locked,
    dockFloatingTab,
    closeFloatingTab,
    handleFocus,
    toggleFloatingCollapsed,
    updateFloatingWindow,
    tabId,
    handleKeyDown,
    startResize,
  ])

  if (!win || !contextValue) return null

  const inset = propInset ?? floatingInset
  const zIndex = floatingBaseZIndex + win.zIndex
  const resolvedWidth = isCollapsed ? undefined : (win.width ?? defaultWidth)
  const resolvedHeight = isCollapsed ? undefined : (win.height ?? defaultHeight)

  const sectionClass = [
    classNames.floatingWindow,
    isFocused ? classNames.floatingWindowFocused : undefined,
    isDragging ? classNames.floatingWindowDragging : undefined,
    isCollapsed ? classNames.floatingWindowCollapsed : undefined,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const sectionElement = (
    <section
      aria-label={ariaLabel ?? tabId}
      data-floating-window={tabId}
      data-floating-mode={resolvedMode}
      data-floating-focused={isFocused ? 'true' : 'false'}
      data-floating-collapsed={isCollapsed ? 'true' : 'false'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className={sectionClass || undefined}
      style={{
        pointerEvents: 'auto',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        maxWidth: '100%',
        maxHeight: '100%',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {children}
    </section>
  )

  if (resolvedMode === 'edge-snap') {
    const effectiveRatio = xRatio ?? (side === 'left' ? 0 : 1)
    return (
      <FloatingWindowContext.Provider value={contextValue}>
        <div
          ref={containerRef}
          style={{
            position: 'absolute',
            inset,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: vertical === 'top' ? 'flex-start' : 'flex-end',
            zIndex,
          }}
        >
          <div aria-hidden="true" style={{ flexGrow: effectiveRatio, pointerEvents: 'none' }} />
          <div
            ref={dragRef}
            style={{
              position: 'relative',
              flexShrink: 0,
              width: resolvedWidth,
              height: resolvedHeight,
              maxWidth: '100%',
              maxHeight: '100%',
              pointerEvents: 'none',
              willChange: 'transform',
            }}
          >
            {sectionElement}
          </div>
          <div aria-hidden="true" style={{ flexGrow: 1 - effectiveRatio, pointerEvents: 'none' }} />
        </div>
      </FloatingWindowContext.Provider>
    )
  }

  // Free placement mode: drop anywhere within container bounds
  return (
    <FloatingWindowContext.Provider value={contextValue}>
      <div
        ref={containerRef}
        style={{
          position: 'absolute',
          inset,
          pointerEvents: 'none',
          zIndex,
        }}
      >
        <div
          ref={dragRef}
          style={{
            position: 'absolute',
            left: x,
            top: y,
            width: resolvedWidth,
            height: resolvedHeight,
            maxWidth: '100%',
            maxHeight: '100%',
            pointerEvents: 'none',
            willChange: 'transform',
          }}
        >
          {sectionElement}
        </div>
      </div>
    </FloatingWindowContext.Provider>
  )
}

FloatingWindow.DragHandle = FloatingDragHandle
FloatingWindow.Content = FloatingContent
FloatingWindow.ResizeHandle = FloatingResizeHandle

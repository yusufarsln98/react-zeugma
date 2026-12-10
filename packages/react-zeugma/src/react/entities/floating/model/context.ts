import { createContext, useContext } from 'react'
import type {
  FloatingPlacementMode,
  FloatingResizeDirection,
  FloatingWindowPatch,
  FloatingWindowState,
} from '../../../shared'

export interface FloatingWindowContextValue {
  /** The full state object of this floating window. */
  window: FloatingWindowState
  /** Resolved placement mode (`window.placementMode ?? global floatingMode`). */
  placementMode: FloatingPlacementMode
  /** Whether this window is currently being dragged. */
  isDragging: boolean
  /** Whether this window is currently being resized. */
  isResizing: boolean
  /** Whether this window is the focused (topmost) floating window. */
  isFocused: boolean
  /** Whether this window is collapsed. */
  isCollapsed: boolean
  /** Whether the dashboard layout is locked. */
  locked: boolean
  /** Docks this floating window back into the tiled layout (preserving its widget instance). */
  dock: (targetPaneId?: string) => void
  /** Closes and removes this floating window. */
  close: () => void
  /** Brings this floating window to the front. */
  focus: () => void
  /** Toggles collapsed state. */
  toggleCollapsed: () => void
  /** Patches geometry/options on this floating window. */
  update: (patch: FloatingWindowPatch) => void
  /** Internal keyboard handler attached to `<FloatingWindow.DragHandle>`. */
  handleKeyDown: (event: React.KeyboardEvent<HTMLElement>) => void
  /** Internal resize start handler attached to `<FloatingWindow.ResizeHandle>`. */
  startResize: (direction: FloatingResizeDirection, event: React.PointerEvent<HTMLElement>) => void
}

export const FloatingWindowContext = createContext<FloatingWindowContextValue | undefined>(
  undefined,
)

export function useFloatingWindowContext(): FloatingWindowContextValue {
  const ctx = useContext(FloatingWindowContext)
  if (!ctx) {
    throw new Error('useFloatingWindowContext must be used within a FloatingWindow component')
  }
  return ctx
}

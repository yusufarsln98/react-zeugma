import type {
  FloatingBounds,
  FloatingHorizontalSide,
  FloatingRect,
  FloatingResizeDirection,
  FloatingVerticalAlign,
  FloatingWindowState,
  FloatTabOptions,
} from '../types'

export const DEFAULT_FLOATING_WIDTH = 360
export const DEFAULT_FLOATING_HEIGHT = 480
export const DEFAULT_FLOATING_MIN_WIDTH = 220
export const DEFAULT_FLOATING_MIN_HEIGHT = 160
export const DEFAULT_FLOATING_EDGE_SNAP_THRESHOLD = 56
export const DEFAULT_FLOATING_DRAG_THRESHOLD = 4
export const DEFAULT_FLOATING_KEYBOARD_STEP_PX = 24
export const DEFAULT_FLOATING_KEYBOARD_RATIO_STEP = 0.1
export const DEFAULT_FLOATING_KEYBOARD_SNAP_RATIO = 0.06
export const DEFAULT_FLOATING_CASCADE_OFFSET = 28

export interface EdgeSnapResult {
  side: FloatingHorizontalSide
  vertical: FloatingVerticalAlign
  xRatio: number | null
}

export interface ResizeConstraints {
  minWidth: number
  minHeight: number
  maxWidth: number
  maxHeight: number
}

/**
 * Creates a new `FloatingWindowState` with sensible defaults and cascaded
 * free-mode coordinates so multiple floating windows don't stack identically.
 */
export function createFloatingWindow(
  tabId: string,
  options?: FloatTabOptions,
  existingWindows: readonly FloatingWindowState[] = [],
): FloatingWindowState {
  const maxZ = existingWindows.reduce((acc, w) => Math.max(acc, w.zIndex), 0)
  const cascadeIndex = existingWindows.length % 8
  const defaultOffset = 24 + cascadeIndex * DEFAULT_FLOATING_CASCADE_OFFSET

  return {
    id: tabId,
    tabId,
    placementMode: options?.placementMode,
    x: options?.x ?? defaultOffset,
    y: options?.y ?? defaultOffset,
    width: options?.width ?? DEFAULT_FLOATING_WIDTH,
    height: options?.height ?? DEFAULT_FLOATING_HEIGHT,
    side: options?.side ?? 'right',
    vertical: options?.vertical ?? 'top',
    xRatio: options?.xRatio ?? null,
    isCollapsed: options?.isCollapsed ?? false,
    zIndex: maxZ + 1,
  }
}

/**
 * Resolves the committed edge-snap position after a drag gesture:
 * - Snaps vertically to `'top'` or `'bottom'` based on the panel's vertical center.
 * - Snaps magnetically to `'left'` or `'right'` when within `edgeSnapThreshold` px.
 * - Otherwise preserves the free horizontal ratio (0..1) along the top/bottom axis.
 */
export function resolveEdgeSnapDrop(
  panelRect: FloatingRect,
  containerRect: FloatingRect,
  edgeSnapThreshold: number = DEFAULT_FLOATING_EDGE_SNAP_THRESHOLD,
): EdgeSnapResult {
  const distLeft = panelRect.left - containerRect.left
  const distRight = containerRect.right - panelRect.right
  const centerY = panelRect.top + panelRect.height / 2
  const vertical: FloatingVerticalAlign =
    centerY < containerRect.top + containerRect.height / 2 ? 'top' : 'bottom'

  if (distLeft <= edgeSnapThreshold) {
    return { side: 'left', vertical, xRatio: null }
  }
  if (distRight <= edgeSnapThreshold) {
    return { side: 'right', vertical, xRatio: null }
  }

  const available = Math.max(1, containerRect.width - panelRect.width)
  const xRatio = Math.min(1, Math.max(0, distLeft / available))
  const side: FloatingHorizontalSide = xRatio < 0.5 ? 'left' : 'right'
  return { side, vertical, xRatio }
}

/**
 * Clamps free-mode `(x, y)` coordinates so the panel stays inside the container bounds.
 */
export function clampFreePosition(
  x: number,
  y: number,
  panelWidth: number,
  panelHeight: number,
  containerWidth: number,
  containerHeight: number,
): { x: number; y: number } {
  const maxX = Math.max(0, containerWidth - panelWidth)
  const maxY = Math.max(0, containerHeight - panelHeight)
  return {
    x: Math.round(Math.min(maxX, Math.max(0, x))),
    y: Math.round(Math.min(maxY, Math.max(0, y))),
  }
}

/**
 * Computes new `{ x, y, width, height }` bounds during an 8-direction resize drag,
 * respecting minimum sizes and container boundaries.
 */
export function computeResizedBounds(
  start: FloatingBounds,
  deltaX: number,
  deltaY: number,
  direction: FloatingResizeDirection,
  constraints: ResizeConstraints,
): FloatingBounds {
  let { x, y, width, height } = start
  const { minWidth, minHeight, maxWidth, maxHeight } = constraints

  if (direction.includes('e')) {
    const proposed = start.width + deltaX
    width = Math.min(Math.max(minWidth, proposed), Math.max(minWidth, maxWidth - start.x))
  }

  if (direction.includes('s')) {
    const proposed = start.height + deltaY
    height = Math.min(Math.max(minHeight, proposed), Math.max(minHeight, maxHeight - start.y))
  }

  if (direction.includes('w')) {
    const rightEdge = start.x + start.width
    const maxDelta = start.width - minWidth
    const minDelta = -start.x
    const clampedDelta = Math.min(maxDelta, Math.max(minDelta, deltaX))
    x = start.x + clampedDelta
    width = rightEdge - x
  }

  if (direction.includes('n')) {
    const bottomEdge = start.y + start.height
    const maxDelta = start.height - minHeight
    const minDelta = -start.y
    const clampedDelta = Math.min(maxDelta, Math.max(minDelta, deltaY))
    y = start.y + clampedDelta
    height = bottomEdge - y
  }

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  }
}

/**
 * Computes the next edge-snap position for an Arrow key press.
 * Returns `null` if the key is not an arrow key.
 */
export function stepEdgeSnapKeyboard(
  current: EdgeSnapResult,
  key: string,
  ratioStep: number = DEFAULT_FLOATING_KEYBOARD_RATIO_STEP,
  snapRatio: number = DEFAULT_FLOATING_KEYBOARD_SNAP_RATIO,
): EdgeSnapResult | null {
  if (key === 'ArrowUp') {
    return { side: current.side, vertical: 'top', xRatio: current.xRatio }
  }
  if (key === 'ArrowDown') {
    return { side: current.side, vertical: 'bottom', xRatio: current.xRatio }
  }
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') {
    return null
  }

  const base = current.xRatio ?? (current.side === 'left' ? 0 : 1)
  const step = key === 'ArrowLeft' ? -ratioStep : ratioStep
  const next = Math.min(1, Math.max(0, base + step))

  if (next <= snapRatio) {
    return { side: 'left', vertical: current.vertical, xRatio: null }
  }
  if (next >= 1 - snapRatio) {
    return { side: 'right', vertical: current.vertical, xRatio: null }
  }
  return {
    side: next < 0.5 ? 'left' : 'right',
    vertical: current.vertical,
    xRatio: next,
  }
}

/**
 * Computes the next free-mode position for an Arrow key press.
 * Returns `null` if the key is not an arrow key.
 */
export function stepFreeKeyboard(
  current: { x: number; y: number },
  key: string,
  panelWidth: number,
  panelHeight: number,
  containerWidth: number,
  containerHeight: number,
  stepPx: number = DEFAULT_FLOATING_KEYBOARD_STEP_PX,
): { x: number; y: number } | null {
  let nextX = current.x
  let nextY = current.y

  if (key === 'ArrowLeft') nextX -= stepPx
  else if (key === 'ArrowRight') nextX += stepPx
  else if (key === 'ArrowUp') nextY -= stepPx
  else if (key === 'ArrowDown') nextY += stepPx
  else return null

  return clampFreePosition(nextX, nextY, panelWidth, panelHeight, containerWidth, containerHeight)
}

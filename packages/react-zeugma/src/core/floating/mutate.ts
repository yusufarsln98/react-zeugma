import type { FloatingWindowPatch, FloatingWindowState, FloatTabOptions } from '../types'
import { createFloatingWindow } from './geometry'

/**
 * Normalizes z-index values to sequential 1..N integers while preserving relative stack order.
 */
function normalizeZIndices(windows: FloatingWindowState[]): FloatingWindowState[] {
  if (windows.length === 0) return windows
  const sortedIndices = windows
    .map((win, index) => ({ index, zIndex: win.zIndex }))
    .sort((a, b) => a.zIndex - b.zIndex)

  const rankByIndex = new Map<number, number>()
  sortedIndices.forEach((entry, rank) => {
    rankByIndex.set(entry.index, rank + 1)
  })

  return windows.map((win, index) => {
    const nextZ = rankByIndex.get(index) ?? win.zIndex
    return win.zIndex === nextZ ? win : { ...win, zIndex: nextZ }
  })
}

/** Finds a floating window by `tabId` or `id`. */
export function findFloatingWindow(
  windows: readonly FloatingWindowState[],
  tabId: string,
): FloatingWindowState | null {
  return windows.find((w) => w.tabId === tabId || w.id === tabId) ?? null
}

/**
 * Adds a new floating window for `tabId`, or focuses & expands it if already floating.
 */
export function addFloatingWindow(
  windows: readonly FloatingWindowState[],
  tabId: string,
  options?: FloatTabOptions,
): FloatingWindowState[] {
  const existing = findFloatingWindow(windows, tabId)
  if (existing) {
    const patched = windows.map((w) =>
      w.tabId === existing.tabId
        ? {
            ...w,
            ...(options?.placementMode !== undefined
              ? { placementMode: options.placementMode }
              : {}),
            ...(options?.x !== undefined ? { x: options.x } : {}),
            ...(options?.y !== undefined ? { y: options.y } : {}),
            ...(options?.width !== undefined ? { width: options.width } : {}),
            ...(options?.height !== undefined ? { height: options.height } : {}),
            ...(options?.side !== undefined ? { side: options.side } : {}),
            ...(options?.vertical !== undefined ? { vertical: options.vertical } : {}),
            ...(options?.xRatio !== undefined ? { xRatio: options.xRatio } : {}),
            isCollapsed: options?.isCollapsed ?? false,
          }
        : w,
    )
    return focusFloatingWindow(patched, existing.tabId)
  }

  const nextWindow = createFloatingWindow(tabId, options, windows)
  return normalizeZIndices([...windows, nextWindow])
}

/** Removes a floating window by `tabId` or `id`. */
export function removeFloatingWindow(
  windows: readonly FloatingWindowState[],
  tabId: string,
): FloatingWindowState[] {
  const exists = windows.some((w) => w.tabId === tabId || w.id === tabId)
  if (!exists) return windows as FloatingWindowState[]
  return normalizeZIndices(windows.filter((w) => w.tabId !== tabId && w.id !== tabId))
}

/** Patches geometry/options on a floating window by `tabId` or `id`. */
export function updateFloatingWindow(
  windows: readonly FloatingWindowState[],
  tabId: string,
  patch: FloatingWindowPatch,
): FloatingWindowState[] {
  let changed = false
  const next = windows.map((w) => {
    if (w.tabId !== tabId && w.id !== tabId) return w
    const merged: FloatingWindowState = { ...w, ...patch }
    if (
      merged.x === w.x &&
      merged.y === w.y &&
      merged.width === w.width &&
      merged.height === w.height &&
      merged.side === w.side &&
      merged.vertical === w.vertical &&
      merged.xRatio === w.xRatio &&
      merged.isCollapsed === w.isCollapsed &&
      merged.placementMode === w.placementMode
    ) {
      return w
    }
    changed = true
    return merged
  })
  return changed ? next : (windows as FloatingWindowState[])
}

/** Brings the target floating window to the top of the z-index stack. */
export function focusFloatingWindow(
  windows: readonly FloatingWindowState[],
  tabId: string,
): FloatingWindowState[] {
  const target = findFloatingWindow(windows, tabId)
  if (!target) return windows as FloatingWindowState[]

  const maxZ = windows.reduce((acc, w) => Math.max(acc, w.zIndex), 0)
  const isAlreadyTop =
    target.zIndex === maxZ && windows.filter((w) => w.zIndex === maxZ).length === 1
  if (isAlreadyTop) return windows as FloatingWindowState[]

  const bumped = windows.map((w) => (w.tabId === target.tabId ? { ...w, zIndex: maxZ + 1 } : w))
  return normalizeZIndices(bumped)
}

/** Shallow-structural equality check for two floating window arrays. */
export function areFloatingWindowsEqual(
  a: readonly FloatingWindowState[],
  b: readonly FloatingWindowState[],
): boolean {
  if (a === b) return true
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    const wa = a[i]
    const wb = b[i]
    if (
      wa.id !== wb.id ||
      wa.tabId !== wb.tabId ||
      wa.placementMode !== wb.placementMode ||
      wa.x !== wb.x ||
      wa.y !== wb.y ||
      wa.width !== wb.width ||
      wa.height !== wb.height ||
      wa.side !== wb.side ||
      wa.vertical !== wb.vertical ||
      wa.xRatio !== wb.xRatio ||
      wa.isCollapsed !== wb.isCollapsed ||
      wa.zIndex !== wb.zIndex
    ) {
      return false
    }
  }
  return true
}

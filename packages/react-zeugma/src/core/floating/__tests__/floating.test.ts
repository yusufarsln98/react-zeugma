import { describe, it, expect } from 'vitest'
import {
  addFloatingWindow,
  areFloatingWindowsEqual,
  clampFreePosition,
  computeResizedBounds,
  createFloatingWindow,
  findFloatingWindow,
  focusFloatingWindow,
  removeFloatingWindow,
  resolveEdgeSnapDrop,
  stepEdgeSnapKeyboard,
  stepFreeKeyboard,
  updateFloatingWindow,
} from '../index'

describe('core/floating — geometry & pure mutations', () => {
  describe('createFloatingWindow', () => {
    it('creates sensible defaults and cascades free coordinates', () => {
      const first = createFloatingWindow('tab-1')
      const second = createFloatingWindow('tab-2', undefined, [first])

      expect(first.id).toBe('tab-1')
      expect(first.tabId).toBe('tab-1')
      expect(first.side).toBe('right')
      expect(first.vertical).toBe('top')
      expect(first.xRatio).toBeNull()
      expect(first.isCollapsed).toBe(false)
      expect(first.zIndex).toBe(1)

      expect(second.zIndex).toBe(2)
      expect(second.x).toBeGreaterThan(first.x!)
      expect(second.y).toBeGreaterThan(first.y!)
    })

    it('respects explicit placement and geometry options', () => {
      const win = createFloatingWindow('tab-1', {
        placementMode: 'edge-snap',
        side: 'left',
        vertical: 'bottom',
        xRatio: 0.4,
        width: 420,
        height: 300,
      })

      expect(win.placementMode).toBe('edge-snap')
      expect(win.side).toBe('left')
      expect(win.vertical).toBe('bottom')
      expect(win.xRatio).toBe(0.4)
      expect(win.width).toBe(420)
      expect(win.height).toBe(300)
    })
  })

  describe('resolveEdgeSnapDrop', () => {
    const container = { left: 0, top: 0, right: 1000, bottom: 800, width: 1000, height: 800 }

    it('snaps magnetically to top-left when within threshold', () => {
      const panel = { left: 30, top: 50, right: 330, bottom: 250, width: 300, height: 200 }
      expect(resolveEdgeSnapDrop(panel, container, 56)).toEqual({
        side: 'left',
        vertical: 'top',
        xRatio: null,
      })
    })

    it('snaps magnetically to bottom-right when within threshold', () => {
      const panel = { left: 660, top: 550, right: 960, bottom: 750, width: 300, height: 200 }
      expect(resolveEdgeSnapDrop(panel, container, 56)).toEqual({
        side: 'right',
        vertical: 'bottom',
        xRatio: null,
      })
    })

    it('preserves free horizontal ratio when dropped away from edges', () => {
      // available = 1000 - 300 = 700, distLeft = 350 -> xRatio = 0.5
      const panel = { left: 350, top: 100, right: 650, bottom: 300, width: 300, height: 200 }
      const result = resolveEdgeSnapDrop(panel, container, 56)
      expect(result.vertical).toBe('top')
      expect(result.side).toBe('right')
      expect(result.xRatio).toBeCloseTo(0.5, 5)
    })
  })

  describe('clampFreePosition', () => {
    it('clamps coordinates inside container bounds', () => {
      expect(clampFreePosition(-40, 900, 300, 200, 1000, 800)).toEqual({ x: 0, y: 600 })
      expect(clampFreePosition(850, -10, 300, 200, 1000, 800)).toEqual({ x: 700, y: 0 })
      expect(clampFreePosition(120.4, 240.6, 300, 200, 1000, 800)).toEqual({ x: 120, y: 241 })
    })
  })

  describe('computeResizedBounds', () => {
    const start = { x: 100, y: 100, width: 300, height: 200 }
    const constraints = { minWidth: 200, minHeight: 150, maxWidth: 1000, maxHeight: 800 }

    it('resizes south-east within constraints', () => {
      expect(computeResizedBounds(start, 80, 50, 'se', constraints)).toEqual({
        x: 100,
        y: 100,
        width: 380,
        height: 250,
      })
    })

    it('enforces minimum size when shrinking north-west', () => {
      expect(computeResizedBounds(start, 200, 200, 'nw', constraints)).toEqual({
        x: 200,
        y: 150,
        width: 200,
        height: 150,
      })
    })

    it('clamps west and north expansion to container origin (0, 0)', () => {
      expect(computeResizedBounds(start, -250, -250, 'nw', constraints)).toEqual({
        x: 0,
        y: 0,
        width: 400,
        height: 300,
      })
    })
  })

  describe('keyboard movement', () => {
    it('steps edge-snap mode vertically and horizontally with magnetic snapping', () => {
      expect(
        stepEdgeSnapKeyboard({ side: 'right', vertical: 'top', xRatio: null }, 'ArrowDown'),
      ).toEqual({
        side: 'right',
        vertical: 'bottom',
        xRatio: null,
      })

      const movedLeft = stepEdgeSnapKeyboard(
        { side: 'right', vertical: 'top', xRatio: null },
        'ArrowLeft',
      )
      expect(movedLeft).toEqual({ side: 'right', vertical: 'top', xRatio: 0.9 })

      const snappedLeft = stepEdgeSnapKeyboard(
        { side: 'left', vertical: 'top', xRatio: 0.08 },
        'ArrowLeft',
      )
      expect(snappedLeft).toEqual({ side: 'left', vertical: 'top', xRatio: null })
    })

    it('steps free mode and clamps to container bounds', () => {
      expect(stepFreeKeyboard({ x: 10, y: 10 }, 'ArrowLeft', 200, 200, 800, 600, 24)).toEqual({
        x: 0,
        y: 10,
      })
      expect(stepFreeKeyboard({ x: 100, y: 100 }, 'ArrowDown', 200, 200, 800, 600, 24)).toEqual({
        x: 100,
        y: 124,
      })
      expect(stepFreeKeyboard({ x: 100, y: 100 }, 'Enter', 200, 200, 800, 600)).toBeNull()
    })
  })

  describe('immutable window mutations', () => {
    it('adds, focuses, updates, and removes windows with normalized z-indices', () => {
      let list = addFloatingWindow([], 'a')
      list = addFloatingWindow(list, 'b')
      list = addFloatingWindow(list, 'c')
      expect(list.map((w) => [w.tabId, w.zIndex])).toEqual([
        ['a', 1],
        ['b', 2],
        ['c', 3],
      ])

      list = focusFloatingWindow(list, 'a')
      expect(findFloatingWindow(list, 'a')?.zIndex).toBe(3)
      expect(findFloatingWindow(list, 'c')?.zIndex).toBe(2)

      const updated = updateFloatingWindow(list, 'b', { isCollapsed: true, x: 50 })
      expect(findFloatingWindow(updated, 'b')?.isCollapsed).toBe(true)
      expect(findFloatingWindow(updated, 'b')?.x).toBe(50)
      expect(areFloatingWindowsEqual(list, updated)).toBe(false)

      const removed = removeFloatingWindow(updated, 'a')
      expect(removed).toHaveLength(2)
      expect(removed.map((w) => w.zIndex).sort()).toEqual([1, 2])
    })
  })
})

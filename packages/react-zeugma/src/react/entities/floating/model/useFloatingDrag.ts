import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import type {
  FloatingHorizontalSide,
  FloatingPlacementMode,
  FloatingVerticalAlign,
} from '../../../shared'
import {
  DEFAULT_FLOATING_DRAG_THRESHOLD,
  DEFAULT_FLOATING_EDGE_SNAP_THRESHOLD,
  clampFreePosition,
  resolveEdgeSnapDrop,
  stepEdgeSnapKeyboard,
  stepFreeKeyboard,
} from '../../../../core/floating'

const INTERACTIVE_SELECTOR = 'button, a, input, select, textarea, [role="slider"], [role="switch"]'
const FLIP_TRANSITION = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)'

interface DragSession {
  pointerId: number
  startClientX: number
  startClientY: number
  minOffsetX: number
  maxOffsetX: number
  minOffsetY: number
  maxOffsetY: number
  currentOffsetX: number
  currentOffsetY: number
  hasMoved: boolean
}

export interface UseFloatingDragOptions {
  placementMode: FloatingPlacementMode
  side: FloatingHorizontalSide
  vertical: FloatingVerticalAlign
  xRatio: number | null
  x: number
  y: number
  isCollapsed: boolean
  locked: boolean
  edgeSnapThreshold?: number
  onCommitEdgeSnap: (next: {
    side: FloatingHorizontalSide
    vertical: FloatingVerticalAlign
    xRatio: number | null
  }) => void
  onCommitFree: (next: { x: number; y: number }) => void
  onInteract?: () => void
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * 60fps direct-DOM 2D drag controller for floating windows.
 *
 * Writes `transform: translate3d(...)` directly to the DOM during pointer moves
 * (zero React re-renders mid-drag) and commits final state once on pointerup.
 * Supports both `'edge-snap'` (top/bottom aligned with FLIP transition) and
 * `'free'` (drop anywhere) placement modes.
 */
export function useFloatingDrag({
  placementMode,
  side,
  vertical,
  xRatio,
  x,
  y,
  isCollapsed,
  locked,
  edgeSnapThreshold = DEFAULT_FLOATING_EDGE_SNAP_THRESHOLD,
  onCommitEdgeSnap,
  onCommitFree,
  onInteract,
}: UseFloatingDragOptions) {
  const containerRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<HTMLDivElement>(null)
  const flipFromRef = useRef<{ left: number; top: number } | null>(null)
  const dragSessionRef = useRef<DragSession | null>(null)
  const cleanupTransitionRef = useRef<(() => void) | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const clearTransition = useCallback(() => {
    if (cleanupTransitionRef.current) {
      cleanupTransitionRef.current()
      cleanupTransitionRef.current = null
    }
  }, [])

  useEffect(() => clearTransition, [clearTransition])

  const animateTransformToZero = useCallback(
    (element: HTMLDivElement, fromX: number, fromY: number) => {
      clearTransition()
      if (prefersReducedMotion() || (Math.abs(fromX) < 0.5 && Math.abs(fromY) < 0.5)) {
        element.style.transition = ''
        element.style.transform = ''
        return
      }

      element.style.transition = 'none'
      element.style.transform = `translate3d(${fromX}px, ${fromY}px, 0)`
      // Force layout flush so the browser registers the starting transform
      void element.offsetHeight

      element.style.transition = FLIP_TRANSITION
      element.style.transform = 'translate3d(0px, 0px, 0)'

      const finish = () => {
        element.style.transition = ''
        element.style.transform = ''
        element.removeEventListener('transitionend', finish)
        window.clearTimeout(timer)
        cleanupTransitionRef.current = null
      }

      element.addEventListener('transitionend', finish)
      const timer = window.setTimeout(finish, 280)
      cleanupTransitionRef.current = () => {
        element.removeEventListener('transitionend', finish)
        window.clearTimeout(timer)
      }
    },
    [clearTransition],
  )

  // FLIP transition when committed edge-snap position changes
  useLayoutEffect(() => {
    const element = dragRef.current
    const from = flipFromRef.current
    if (!element || !from) return
    flipFromRef.current = null

    element.style.transition = 'none'
    element.style.transform = ''
    const rect = element.getBoundingClientRect()
    const offsetX = from.left - rect.left
    const offsetY = from.top - rect.top
    animateTransformToZero(element, offsetX, offsetY)
  }, [side, vertical, xRatio, placementMode, animateTransformToZero])

  const commitEdgeSnap = useCallback(
    (next: {
      side: FloatingHorizontalSide
      vertical: FloatingVerticalAlign
      xRatio: number | null
    }) => {
      const element = dragRef.current
      const unchanged = next.side === side && next.vertical === vertical && next.xRatio === xRatio
      if (!element || unchanged) {
        if (element) {
          const session = dragSessionRef.current
          animateTransformToZero(
            element,
            session?.currentOffsetX ?? 0,
            session?.currentOffsetY ?? 0,
          )
        }
        return
      }
      const rect = element.getBoundingClientRect()
      flipFromRef.current = { left: rect.left, top: rect.top }
      onCommitEdgeSnap(next)
    },
    [side, vertical, xRatio, onCommitEdgeSnap, animateTransformToZero],
  )

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      onInteract?.()
      if (locked || event.button !== 0) return

      const element = dragRef.current
      const container = containerRef.current
      if (!element || !container) return

      const target = event.target as Element
      const isHandle = Boolean(target.closest('[data-floating-handle]'))
      const canDrag = isHandle || (isCollapsed && !target.closest(INTERACTIVE_SELECTOR))
      if (!canDrag) return

      event.preventDefault()
      if (typeof event.currentTarget.setPointerCapture === 'function') {
        event.currentTarget.setPointerCapture(event.pointerId)
      }

      clearTransition()
      element.style.transition = 'none'
      element.style.transform = ''

      const rect = element.getBoundingClientRect()
      const bounds = container.getBoundingClientRect()

      dragSessionRef.current = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        minOffsetX: bounds.left - rect.left,
        maxOffsetX: bounds.right - rect.right,
        minOffsetY: bounds.top - rect.top,
        maxOffsetY: bounds.bottom - rect.bottom,
        currentOffsetX: 0,
        currentOffsetY: 0,
        hasMoved: false,
      }
    },
    [locked, isCollapsed, onInteract, clearTransition],
  )

  const handlePointerMove = useCallback((event: PointerEvent<HTMLElement>) => {
    const session = dragSessionRef.current
    const element = dragRef.current
    if (!session || !element || session.pointerId !== event.pointerId) return

    const deltaX = event.clientX - session.startClientX
    const deltaY = event.clientY - session.startClientY

    if (!session.hasMoved) {
      if (Math.hypot(deltaX, deltaY) < DEFAULT_FLOATING_DRAG_THRESHOLD) return
      session.hasMoved = true
      setIsDragging(true)
    }

    const clampedX = Math.min(session.maxOffsetX, Math.max(session.minOffsetX, deltaX))
    const clampedY = Math.min(session.maxOffsetY, Math.max(session.minOffsetY, deltaY))
    session.currentOffsetX = clampedX
    session.currentOffsetY = clampedY
    element.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0)`
  }, [])

  const handlePointerEnd = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const session = dragSessionRef.current
      if (!session || session.pointerId !== event.pointerId) return

      if (
        typeof event.currentTarget.hasPointerCapture === 'function' &&
        event.currentTarget.hasPointerCapture(event.pointerId)
      ) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }

      setIsDragging(false)

      if (!session.hasMoved) {
        dragSessionRef.current = null
        return
      }

      const element = dragRef.current
      const container = containerRef.current
      if (!element || !container) {
        dragSessionRef.current = null
        return
      }

      const rect = element.getBoundingClientRect()
      const bounds = container.getBoundingClientRect()

      if (placementMode === 'edge-snap') {
        const next = resolveEdgeSnapDrop(rect, bounds, edgeSnapThreshold)
        commitEdgeSnap(next)
        dragSessionRef.current = null
        return
      }

      // Free mode: commit exact clamped (x, y) coordinates
      const clamped = clampFreePosition(
        rect.left - bounds.left,
        rect.top - bounds.top,
        rect.width,
        rect.height,
        bounds.width,
        bounds.height,
      )
      element.style.transition = ''
      element.style.transform = ''
      dragSessionRef.current = null
      onCommitFree(clamped)
    },
    [placementMode, edgeSnapThreshold, commitEdgeSnap, onCommitFree],
  )

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (locked) return

      if (placementMode === 'edge-snap') {
        const next = stepEdgeSnapKeyboard({ side, vertical, xRatio }, event.key)
        if (!next) return
        event.preventDefault()
        commitEdgeSnap(next)
        return
      }

      const element = dragRef.current
      const container = containerRef.current
      if (!element || !container) return
      const rect = element.getBoundingClientRect()
      const bounds = container.getBoundingClientRect()
      const next = stepFreeKeyboard(
        { x, y },
        event.key,
        rect.width,
        rect.height,
        bounds.width,
        bounds.height,
      )
      if (!next) return
      event.preventDefault()
      onCommitFree(next)
    },
    [locked, placementMode, side, vertical, xRatio, x, y, commitEdgeSnap, onCommitFree],
  )

  return {
    isDragging,
    containerRef,
    dragRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerEnd,
    handleKeyDown,
  }
}

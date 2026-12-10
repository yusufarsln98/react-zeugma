import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import type {
  FloatingBounds,
  FloatingPlacementMode,
  FloatingResizeDirection,
} from '../../../shared'
import {
  DEFAULT_FLOATING_MIN_HEIGHT,
  DEFAULT_FLOATING_MIN_WIDTH,
  computeResizedBounds,
} from '../../../../core/floating'

export interface UseFloatingResizeOptions {
  containerRef: RefObject<HTMLDivElement | null>
  dragRef: RefObject<HTMLDivElement | null>
  placementMode: FloatingPlacementMode
  locked: boolean
  minWidth?: number
  minHeight?: number
  onCommitResize: (patch: Partial<FloatingBounds>) => void
  onInteract?: () => void
}

/**
 * Unified 60fps direct-DOM 8-direction resize controller for both `'free'` and `'edge-snap'` modes.
 *
 * Updates inline dimensions directly on the DOM element during pointer move
 * (zero React re-renders) and commits once on pointerup.
 */
export function useFloatingResize({
  containerRef,
  dragRef,
  placementMode,
  locked,
  minWidth = DEFAULT_FLOATING_MIN_WIDTH,
  minHeight = DEFAULT_FLOATING_MIN_HEIGHT,
  onCommitResize,
  onInteract,
}: UseFloatingResizeOptions) {
  const [isResizing, setIsResizing] = useState(false)
  const cleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return () => {
      cleanupRef.current?.()
      cleanupRef.current = null
    }
  }, [])

  const startResize = useCallback(
    (direction: FloatingResizeDirection, event: ReactPointerEvent<HTMLElement>) => {
      onInteract?.()
      if (locked || event.button !== 0) return

      const element = dragRef.current
      const container = containerRef.current
      if (!element || !container) return

      event.preventDefault()
      event.stopPropagation()

      const rect = element.getBoundingClientRect()
      const bounds = container.getBoundingClientRect()

      const startBounds: FloatingBounds = {
        x: rect.left - bounds.left,
        y: rect.top - bounds.top,
        width: rect.width,
        height: rect.height,
      }
      const startClientX = event.clientX
      const startClientY = event.clientY
      let latestBounds = startBounds

      setIsResizing(true)

      const handleMove = (moveEvent: PointerEvent) => {
        const deltaX = moveEvent.clientX - startClientX
        const deltaY = moveEvent.clientY - startClientY
        latestBounds = computeResizedBounds(startBounds, deltaX, deltaY, direction, {
          minWidth,
          minHeight,
          maxWidth: bounds.width,
          maxHeight: bounds.height,
        })

        if (placementMode === 'free') {
          element.style.left = `${latestBounds.x}px`
          element.style.top = `${latestBounds.y}px`
        }
        element.style.width = `${latestBounds.width}px`
        element.style.height = `${latestBounds.height}px`
      }

      const handleEnd = () => {
        window.removeEventListener('pointermove', handleMove)
        window.removeEventListener('pointerup', handleEnd)
        window.removeEventListener('pointercancel', handleEnd)
        cleanupRef.current = null
        setIsResizing(false)
        if (placementMode === 'free') {
          onCommitResize(latestBounds)
        } else {
          onCommitResize({ width: latestBounds.width, height: latestBounds.height })
        }
      }

      cleanupRef.current?.()
      window.addEventListener('pointermove', handleMove)
      window.addEventListener('pointerup', handleEnd)
      window.addEventListener('pointercancel', handleEnd)
      cleanupRef.current = () => {
        window.removeEventListener('pointermove', handleMove)
        window.removeEventListener('pointerup', handleEnd)
        window.removeEventListener('pointercancel', handleEnd)
      }
    },
    [containerRef, dragRef, placementMode, locked, minWidth, minHeight, onCommitResize, onInteract],
  )

  return { isResizing, startResize }
}

import React from 'react'
import { FloatingResizeDirection, useZeugmaState } from '../../../shared'
import { useFloatingWindowContext } from '../model'

const DIRECTION_STYLES: Record<FloatingResizeDirection, React.CSSProperties> = {
  n: { top: -3, left: 6, right: 6, height: 6, cursor: 'ns-resize' },
  s: { bottom: -3, left: 6, right: 6, height: 6, cursor: 'ns-resize' },
  e: { right: -3, top: 6, bottom: 6, width: 6, cursor: 'ew-resize' },
  w: { left: -3, top: 6, bottom: 6, width: 6, cursor: 'ew-resize' },
  ne: { top: -3, right: -3, width: 12, height: 12, cursor: 'nesw-resize' },
  nw: { top: -3, left: -3, width: 12, height: 12, cursor: 'nwse-resize' },
  se: { bottom: -3, right: -3, width: 12, height: 12, cursor: 'nwse-resize' },
  sw: { bottom: -3, left: -3, width: 12, height: 12, cursor: 'nesw-resize' },
}

export interface FloatingResizeHandleProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Edge or corner direction for this resize handle. Defaults to `'se'`. */
  direction?: FloatingResizeDirection
}

export const FloatingResizeHandle: React.FC<FloatingResizeHandleProps> = ({
  direction = 'se',
  className,
  style,
  children,
  ...rest
}) => {
  const { locked, isCollapsed, startResize } = useFloatingWindowContext()
  const { classNames } = useZeugmaState()

  if (locked || isCollapsed) {
    return null
  }

  const mergedClassName = `${classNames.floatingResizeHandle || ''} ${className || ''}`.trim()

  return (
    <div
      data-floating-resize-handle={direction}
      aria-hidden="true"
      className={mergedClassName || undefined}
      onPointerDown={(event) => startResize(direction, event)}
      style={{
        position: 'absolute',
        zIndex: 5,
        touchAction: 'none',
        ...DIRECTION_STYLES[direction],
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  )
}

import React from 'react'
import { useZeugmaState } from '../../../shared'
import { useFloatingWindowContext } from '../model'

export interface FloatingDragHandleProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode
}

export const FloatingDragHandle: React.FC<FloatingDragHandleProps> = ({
  children,
  className,
  style,
  onKeyDown,
  ...rest
}) => {
  const { isDragging, locked, handleKeyDown } = useFloatingWindowContext()
  const { classNames } = useZeugmaState()

  const mergedClassName = `${classNames.floatingDragHandle || ''} ${className || ''}`.trim()

  const handleCombinedKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    handleKeyDown(event)
    onKeyDown?.(event)
  }

  return (
    <div
      data-floating-handle=""
      role="button"
      tabIndex={locked ? -1 : 0}
      aria-label={rest['aria-label'] ?? 'Move floating window'}
      className={mergedClassName || undefined}
      onKeyDown={handleCombinedKeyDown}
      style={{
        cursor: locked ? 'default' : isDragging ? 'grabbing' : 'grab',
        touchAction: 'none',
        userSelect: 'none',
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  )
}

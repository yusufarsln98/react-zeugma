import React from 'react'
import { FloatingWindowState, useZeugmaState } from '../../../shared'

export interface FloatingLayerProps {
  /** Render function mapping each active `FloatingWindowState` to a `<FloatingWindow>` element. */
  renderFloatingWindow?: (window: FloatingWindowState) => React.ReactNode
  /** Optional CSS class applied to the floating layer container. */
  className?: string
  /** Optional inline CSS style applied to the floating layer container. */
  style?: React.CSSProperties
}

/**
 * Headless overlay container that renders all active floating windows from the Zeugma context.
 *
 * Automatically mounted inside `<PaneTree>` when `renderFloatingWindow` is provided on `<Zeugma>`,
 * or can be mounted manually anywhere inside a `<Zeugma>` Provider Mode tree (e.g. above sidebars).
 */
export const FloatingLayer: React.FC<FloatingLayerProps> = ({
  renderFloatingWindow: propRenderFloatingWindow,
  className,
  style,
}) => {
  const {
    floatingWindows,
    fullscreenPaneId,
    classNames,
    renderFloatingWindow: contextRenderFloatingWindow,
  } = useZeugmaState()

  const renderFn = propRenderFloatingWindow ?? contextRenderFloatingWindow
  if (!renderFn || floatingWindows.length === 0 || fullscreenPaneId !== null) {
    return null
  }

  const mergedClassName = `${classNames.floatingLayer || ''} ${className || ''}`.trim()

  return (
    <div
      data-zeugma-floating-layer=""
      className={mergedClassName || undefined}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        ...style,
      }}
    >
      {floatingWindows.map((win) => (
        <React.Fragment key={win.id}>{renderFn(win)}</React.Fragment>
      ))}
    </div>
  )
}

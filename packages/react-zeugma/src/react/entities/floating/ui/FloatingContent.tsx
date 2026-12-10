import React, { useContext, useEffect, useMemo, useRef } from 'react'
import { PortalRegistryContext, TabDetails, useZeugmaState } from '../../../shared'
import { useFloatingWindowContext } from '../model'

export interface FloatingContentProps {
  /**
   * Optional render callback `(tab) => ReactNode` or static content.
   * When omitted, reuses the widget renderer already registered by `<Pane.Content>`
   * so floating a tiled tab requires zero duplication and zero remounts.
   */
  children?: React.ReactNode | ((tab: TabDetails) => React.ReactNode)
  className?: string
  style?: React.CSSProperties
}

export const FloatingContent: React.FC<FloatingContentProps> = ({ children, className, style }) => {
  const { window: win } = useFloatingWindowContext()
  const { classNames } = useZeugmaState()
  const targetRef = useRef<HTMLDivElement | null>(null)
  const portalRegistry = useContext(PortalRegistryContext)

  if (!portalRegistry) {
    throw new Error('FloatingWindow.Content must be used within a Zeugma provider')
  }

  const { registerPortalTarget, registerRenderCallback } = portalRegistry
  const tabId = win.tabId

  const renderCallback = useMemo(() => {
    if (children === undefined) return null
    if (typeof children === 'function') {
      return children as (tab: TabDetails) => React.ReactNode
    }
    return () => children
  }, [children])

  // Register synchronously during render only when explicit children were passed
  if (renderCallback) {
    registerRenderCallback(tabId, renderCallback)
  }

  useEffect(() => {
    const el = targetRef.current
    registerPortalTarget(tabId, el)
    return () => {
      registerPortalTarget(tabId, null, el)
    }
  }, [tabId, registerPortalTarget])

  const mergedClassName = `${classNames.floatingContent || ''} ${className || ''}`.trim()

  return (
    <div
      ref={targetRef}
      id={`zeugma-floating-target-${tabId}`}
      className={mergedClassName || undefined}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        minHeight: 0,
        flex: 1,
        ...style,
      }}
    />
  )
}

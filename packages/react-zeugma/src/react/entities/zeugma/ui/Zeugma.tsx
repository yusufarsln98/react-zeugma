import React, { useMemo, useCallback, useEffect } from 'react'
import { DndContext } from '@dnd-kit/core'

import {
  ZeugmaStateContext,
  ZeugmaActionsContext,
  PortalRegistryContext,
  ZeugmaDragContext,
  ZeugmaMetadataContext,
  ZeugmaDragStateValue,
  ZeugmaProps,
  BaseZeugmaProps,
  ZeugmaControllerInternal,
  useShallowStable,
  TabDetails,
  ZeugmaClassNames,
  FloatingWindowState,
} from '../../../shared'
import {
  usePortalRegistry,
  useZeugmaDnd,
  useAllTabIds,
  useZeugmaDragMeasurement,
  useZeugmaPopouts,
} from '../model'
import { CursorOverlay } from './CursorOverlay'
import { PortalHostItem } from './PortalHostItem'
import { DragOverlayPreview } from './DragOverlayPreview'
import { PaneTree } from '../../../widgets/pane-tree'

const EMPTY_CLASSNAMES: ZeugmaClassNames = Object.freeze({})
const EMPTY_POPPED_OUT_TAB_IDS: string[] = Object.freeze([]) as unknown as string[]
const EMPTY_FLOATING_WINDOWS: FloatingWindowState[] = Object.freeze(
  [],
) as unknown as FloatingWindowState[]

const DISMISSING_TRANSFORM_STYLE: React.CSSProperties = {
  transition: 'transform 150ms cubic-bezier(0.2, 0, 0, 1)',
  transform: 'scale(0.8)',
  transformOrigin: 'top left',
}

const NORMAL_TRANSFORM_STYLE: React.CSSProperties = {
  transition: 'transform 150ms cubic-bezier(0.2, 0, 0, 1)',
  transform: 'scale(1)',
  transformOrigin: 'top left',
}

const PORTAL_HOST_STYLE: React.CSSProperties = { display: 'none' }

const ZeugmaProviderInternal: React.FC<
  BaseZeugmaProps & { children?: React.ReactNode; renderPane?: (paneId: string) => React.ReactNode }
> = (props) => {
  const {
    controller,
    children,
    renderDragOverlay,
    classNames = EMPTY_CLASSNAMES,
    renderPane,
    resizerSize,

    // Configuration settings
    dragActivationDistance = 8,
    snapThreshold = 8,
    minSplitPercentage = 5,
    maxSplitPercentage = 95,
    enableDragToDismiss = false,
    dismissThreshold = 60,

    // Callbacks
    onRemove,
    onDragStart,
    onDragEnd,
    onResizeStart,
    onResize,
    onResizeEnd,
    onDismissIntentChange,

    renderPopoutWrapper,
    renderPopoutPlaceholder,
    popoutUrl,
    renderFloatingWindow,
    floatingEdgeSnapThreshold,
    floatingInset,
    floatingBaseZIndex,
    floatingMinWidth,
    floatingMinHeight,
  } = props

  const internalController = controller as ZeugmaControllerInternal
  const {
    layout,
    setLayout,
    setMetadata,
    hydrate,
    _internalSetLayout,
    _commitDndLayout,
    renderingLayout,
    fullscreenPaneId,
    setFullscreenPaneId,
    locked,
    setLocked,
    findPaneById,
    findPaneContainingTab,
    findTabById,
    getTabMetadata,
    getActiveTabMetadata,
    getMetadataMap,
    subscribeTabMetadata,
    activeId,
    setActiveId,
    activeType,
    setActiveType,
    dismissIntentId,
    setDismissIntentId,
    containerRef,
    setContainerRef,
    removePane,
    addTab,
    updateTabMetadata,
    updatePaneLock,
    selectTab,
    mergeTab,
    removeTab,
    splitPane,
    splitTab,
    updateSplitPercentage,
    moveTab,
    poppedOutTabIds = EMPTY_POPPED_OUT_TAB_IDS,
    popoutTab,
    dockTab,
    floatingWindows = EMPTY_FLOATING_WINDOWS,
    focusedFloatingId = null,
    floatingMode = 'free',
    setFloatingWindows,
    setFloatingMode,
    floatTab,
    dockFloatingTab,
    closeFloatingTab,
    updateFloatingWindow,
    focusFloatingWindow,
    toggleFloatingCollapsed,
    findFloatingWindow,
    isTabFloating,
  } = internalController

  const {
    portalTargets,
    registerPortalTarget,
    registerPopoutTarget,
    registerRenderCallback,
    renderCallbacksRef,
    registerRenderPane,
    renderPaneRef,
    registerTabHeader,
    tabHeadersRef,
    activeIdRef,
  } = usePortalRegistry()

  useZeugmaPopouts({
    poppedOutTabIds,
    registerPopoutTarget,
    findTabById,
    dockTab,
    popoutUrl,
  })

  const isTabPoppedOut = useCallback(
    (tabId: string) => poppedOutTabIds.includes(tabId),
    [poppedOutTabIds],
  )

  const {
    overTabId,
    setOverTabId,
    overTabPosition,
    setOverTabPosition,
    handleDragStartInternal,
    handleDragEndInternal,
  } = useZeugmaDragMeasurement({
    onDragStart,
    onDragEnd,
  })

  const dnd = useZeugmaDnd({
    layout,
    _internalSetLayout,
    setLayout: _commitDndLayout,
    activeId,
    setActiveId,
    activeType,
    setActiveType,
    dismissIntentId,
    setDismissIntentId,
    setOverTabId,
    setOverTabPosition,
    containerRef,

    // Config
    dragActivationDistance,
    enableDragToDismiss,
    dismissThreshold,

    // Callbacks
    onRemove,
    onDragStart: handleDragStartInternal,
    onDragEnd: handleDragEndInternal,
    onDismissIntentChange,

    // Actions
    removeTab,
    removePane,
  })

  // Shallow-memoize classNames to avoid identity busting from inline objects and track all properties
  const stableClassNames = useShallowStable(classNames)

  // State context — reactive values that change during runtime
  const stateValue = useMemo(
    () => ({
      layout,
      renderingLayout,
      setLayout,
      activeId,
      activeType,
      dismissIntentId,
      setContainerRef,
      fullscreenPaneId,
      classNames: stableClassNames,
      onRemove,
      onFullscreenChange: setFullscreenPaneId,
      snapThreshold,
      onResizeStart,
      onResize,
      onResizeEnd,
      minSplitPercentage,
      maxSplitPercentage,
      locked,
      setLocked,
      findPaneById,
      findPaneContainingTab,
      findTabById,
      getTabMetadata,
      getActiveTabMetadata,
      getMetadataMap,
      renderPane,
      resizerSize,
      poppedOutTabIds,
      isTabPoppedOut,
      renderPopoutWrapper,
      renderPopoutPlaceholder,
      floatingWindows,
      focusedFloatingId,
      floatingMode,
      findFloatingWindow,
      isTabFloating,
      renderFloatingWindow,
      floatingEdgeSnapThreshold,
      floatingInset,
      floatingBaseZIndex,
      floatingMinWidth,
      floatingMinHeight,
    }),
    [
      layout,
      renderingLayout,
      activeId,
      activeType,
      dismissIntentId,
      setContainerRef,
      fullscreenPaneId,
      stableClassNames,
      onRemove,
      setFullscreenPaneId,
      snapThreshold,
      onResizeStart,
      onResize,
      onResizeEnd,
      minSplitPercentage,
      maxSplitPercentage,
      setLayout,
      locked,
      setLocked,
      findPaneById,
      findPaneContainingTab,
      findTabById,
      getTabMetadata,
      getActiveTabMetadata,
      getMetadataMap,
      renderPane,
      resizerSize,
      poppedOutTabIds,
      isTabPoppedOut,
      renderPopoutWrapper,
      renderPopoutPlaceholder,
      floatingWindows,
      focusedFloatingId,
      floatingMode,
      findFloatingWindow,
      isTabFloating,
      renderFloatingWindow,
      floatingEdgeSnapThreshold,
      floatingInset,
      floatingBaseZIndex,
      floatingMinWidth,
      floatingMinHeight,
    ],
  )

  const dragValue = useMemo<ZeugmaDragStateValue>(
    () => ({
      overTabId,
      overTabPosition,
    }),
    [overTabId, overTabPosition],
  )

  // Actions context — stable dispatch functions that never change identity
  const actionsValue = useMemo(
    () => ({
      removePane,
      addTab,
      updateTabMetadata,
      updatePaneLock,
      selectTab,
      mergeTab,
      removeTab,
      setFullscreenPaneId,
      setLocked,
      setMetadata,
      hydrate,
      splitPane,
      splitTab,
      updateSplitPercentage,
      moveTab,
      popoutTab,
      dockTab,
      setFloatingWindows,
      setFloatingMode,
      floatTab,
      dockFloatingTab,
      closeFloatingTab,
      updateFloatingWindow,
      focusFloatingWindow,
      toggleFloatingCollapsed,
    }),
    [
      removePane,
      addTab,
      updateTabMetadata,
      updatePaneLock,
      selectTab,
      mergeTab,
      removeTab,
      setFullscreenPaneId,
      setLocked,
      setMetadata,
      hydrate,
      splitPane,
      splitTab,
      updateSplitPercentage,
      moveTab,
      popoutTab,
      dockTab,
      setFloatingWindows,
      setFloatingMode,
      floatTab,
      dockFloatingTab,
      closeFloatingTab,
      updateFloatingWindow,
      focusFloatingWindow,
      toggleFloatingCollapsed,
    ],
  )

  const metadataValue = useMemo(
    () => ({
      getTabMetadata,
      subscribeTabMetadata,
    }),
    [getTabMetadata, subscribeTabMetadata],
  )

  // Collect all tab IDs across both the tiled layout tree and active floating windows
  const allTabIds = useAllTabIds(layout, floatingWindows)

  const tabDetailsMap = useMemo(() => {
    const map = new Map<string, TabDetails>()
    for (const id of allTabIds) {
      const tab = findTabById(id)
      if (tab) {
        map.set(id, tab)
        continue
      }
      const floating = floatingWindows.find((w) => w.tabId === id)
      if (floating) {
        map.set(id, {
          id: floating.tabId,
          paneId: floating.id,
          isActive: !floating.isCollapsed,
          index: 0,
          metadata: getTabMetadata(floating.tabId),
        })
      }
    }
    return map
  }, [allTabIds, findTabById, floatingWindows, getTabMetadata])

  const portalRegistryValue = useMemo(
    () => ({
      registerPortalTarget,
      registerRenderCallback,
      renderCallbacksRef,
      registerRenderPane,
      renderPaneRef,
      registerTabHeader,
      tabHeadersRef,
      activeIdRef,
      registerPopoutTarget,
    }),
    [
      registerPortalTarget,
      registerRenderCallback,
      renderCallbacksRef,
      registerRenderPane,
      renderPaneRef,
      registerTabHeader,
      tabHeadersRef,
      activeIdRef,
      registerPopoutTarget,
    ],
  )

  useEffect(() => {
    if (activeIdRef) {
      activeIdRef.current = activeId
    }
  }, [activeId, activeIdRef])

  const renderCursorOverlay = useCallback(
    (id: string) => {
      const isDismissing = id === dismissIntentId
      return (
        <div style={isDismissing ? DISMISSING_TRANSFORM_STYLE : NORMAL_TRANSFORM_STYLE}>
          <DragOverlayPreview
            activeId={id}
            activeType={activeType!}
            dismissIntentId={dismissIntentId}
            renderDragOverlay={renderDragOverlay}
            renderPaneRef={renderPaneRef}
            renderPane={renderPane}
            tabHeadersRef={tabHeadersRef}
            classNames={stableClassNames}
          />
        </div>
      )
    },
    [
      dismissIntentId,
      activeType,
      renderDragOverlay,
      renderPaneRef,
      renderPane,
      tabHeadersRef,
      stableClassNames,
    ],
  )

  return (
    <ZeugmaMetadataContext.Provider value={metadataValue}>
      <ZeugmaActionsContext.Provider value={actionsValue}>
        <ZeugmaStateContext.Provider value={stateValue}>
          <ZeugmaDragContext.Provider value={dragValue}>
            <PortalRegistryContext.Provider value={portalRegistryValue}>
              <DndContext id="zeugma-dnd-context" {...dnd}>
                {children}
              </DndContext>
              {activeId && activeType && (
                <CursorOverlay
                  activeId={activeId}
                  render={renderCursorOverlay}
                  className={`${stableClassNames.dragOverlay || ''} ${
                    activeId === dismissIntentId ? stableClassNames.dismissPreview || '' : ''
                  }`.trim()}
                />
              )}
              {/* Transparent Portal Host to preserve widget state across pane drags */}
              <div id="zeugma-portal-host" style={PORTAL_HOST_STYLE}>
                {allTabIds.map((tabId) => {
                  const target = portalTargets[tabId]
                  const tabDetails = tabDetailsMap.get(tabId)
                  if (!tabDetails) return null
                  return (
                    <PortalHostItem
                      key={tabId}
                      tabDetails={tabDetails}
                      target={target || null}
                      renderWidget={renderCallbacksRef.current[tabId]}
                    />
                  )
                })}
              </div>
            </PortalRegistryContext.Provider>
          </ZeugmaDragContext.Provider>
        </ZeugmaStateContext.Provider>
      </ZeugmaActionsContext.Provider>
    </ZeugmaMetadataContext.Provider>
  )
}

const ZeugmaRenderer: React.FC<{
  renderPane?: (paneId: string) => React.ReactNode
  resizerSize?: number
  snapThreshold?: number
}> = ({ renderPane, resizerSize, snapThreshold }) => {
  if (!renderPane) {
    throw new Error(
      'Zeugma component requires a renderPane prop when used as a standalone renderer.',
    )
  }
  return (
    <PaneTree renderPane={renderPane} resizerSize={resizerSize} snapThreshold={snapThreshold} />
  )
}

export const Zeugma: React.FC<ZeugmaProps> = (props) => {
  const { children, ...restProps } = props as unknown as {
    children?: React.ReactNode
    renderPane?: (paneId: string) => React.ReactNode
  }

  const { controller } = props as unknown as { controller?: ZeugmaControllerInternal }
  if (!controller) {
    throw new Error('Zeugma component requires a controller.')
  }

  return (
    <ZeugmaProviderInternal
      {...(props as unknown as BaseZeugmaProps & {
        children?: React.ReactNode
        renderPane?: (paneId: string) => React.ReactNode
      })}
    >
      {children !== undefined ? children : <ZeugmaRenderer {...restProps} />}
    </ZeugmaProviderInternal>
  )
}

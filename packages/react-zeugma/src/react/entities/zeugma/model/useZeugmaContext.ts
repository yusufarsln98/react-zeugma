import { useMemo } from 'react'
import { useZeugmaState, useZeugmaActions, ZeugmaController } from '../../../shared'

export const useZeugmaContext = (): ZeugmaController => {
  const state = useZeugmaState()
  const actions = useZeugmaActions()

  return useMemo(
    () => ({
      layout: state.layout,
      setLayout: state.setLayout,
      setMetadata: actions.setMetadata,
      hydrate: actions.hydrate,
      fullscreenPaneId: state.fullscreenPaneId,
      setFullscreenPaneId: actions.setFullscreenPaneId,
      locked: state.locked,
      setLocked: actions.setLocked,
      removePane: actions.removePane,
      addTab: actions.addTab,
      updateTabMetadata: actions.updateTabMetadata,
      updatePaneLock: actions.updatePaneLock,
      selectTab: actions.selectTab,
      mergeTab: actions.mergeTab,
      removeTab: actions.removeTab,
      splitPane: actions.splitPane,
      splitTab: actions.splitTab,
      updateSplitPercentage: actions.updateSplitPercentage,
      moveTab: actions.moveTab,
      findPaneById: state.findPaneById,
      findPaneContainingTab: state.findPaneContainingTab,
      findTabById: state.findTabById,
      getTabMetadata: state.getTabMetadata,
      getActiveTabMetadata: state.getActiveTabMetadata,
      getMetadataMap: state.getMetadataMap,
      poppedOutTabIds: state.poppedOutTabIds,
      popoutTab: actions.popoutTab,
      dockTab: actions.dockTab,
      floatingWindows: state.floatingWindows,
      focusedFloatingId: state.focusedFloatingId,
      floatingMode: state.floatingMode,
      setFloatingWindows: actions.setFloatingWindows,
      setFloatingMode: actions.setFloatingMode,
      floatTab: actions.floatTab,
      dockFloatingTab: actions.dockFloatingTab,
      closeFloatingTab: actions.closeFloatingTab,
      updateFloatingWindow: actions.updateFloatingWindow,
      focusFloatingWindow: actions.focusFloatingWindow,
      toggleFloatingCollapsed: actions.toggleFloatingCollapsed,
      findFloatingWindow: state.findFloatingWindow,
      isTabFloating: state.isTabFloating,
    }),
    [state, actions],
  )
}

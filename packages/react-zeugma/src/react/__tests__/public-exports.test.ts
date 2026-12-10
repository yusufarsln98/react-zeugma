import { describe, it, expect } from 'vitest'
import * as coreApi from '../../index'
import * as reactApi from '../../react'
import * as devtoolsApi from '../../devtools'

describe('Public API Runtime Exports Snapshot', () => {
  it('should preserve all exports from core entry (index.ts)', () => {
    const keys = Object.keys(coreApi).sort()
    expect(keys).toEqual([
      'addFloatingWindow',
      'addTab',
      'areFloatingWindowsEqual',
      'calculateTabDropIndex',
      'clampFreePosition',
      'computeLayout',
      'computeResizedBounds',
      'createFloatingWindow',
      'findFloatingWindow',
      'findPaneById',
      'findPaneContainingTab',
      'findTabById',
      'focusFloatingWindow',
      'generateUniqueId',
      'insertLeaf',
      'isValidTreeNode',
      'mergeTab',
      'movePaneTabs',
      'moveTab',
      'removeFloatingWindow',
      'removePane',
      'removeTab',
      'resolveEdgeSnapDrop',
      'selectTab',
      'splitPane',
      'stepEdgeSnapKeyboard',
      'stepFreeKeyboard',
      'swapTabs',
      'updateFloatingWindow',
      'updatePaneLock',
      'updateSplitPercentage',
    ])
  })

  it('should preserve all exports from react entry (react.ts)', () => {
    const keys = Object.keys(reactApi).sort()
    expect(keys).toEqual([
      'FloatingLayer',
      'FloatingWindow',
      'Pane',
      'PaneTree',
      'RenderCounterBadge',
      'RenderCounterFooter',
      'Zeugma',
      'useFloatingWindowContext',
      'usePaneContext',
      'useRenderCounter',
      'useResizer',
      'useTabMetadata',
      'useZeugma',
      'useZeugmaContext',
    ])
  })

  it('should preserve all exports from devtools entry (devtools.ts)', () => {
    const keys = Object.keys(devtoolsApi).sort()
    expect(keys).toEqual([
      'RenderCounterBadge',
      'RenderCounterFooter',
      'clearAllCounters',
      'resetCounterRecord',
      'useRenderCounter',
    ])
  })
})

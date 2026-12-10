/**
 * react-zeugma — core (framework-agnostic)
 *
 * Recursive layout tree data structures, immutable tree mutators and queries,
 * bounding-box layout calculation, drop-target resolution, pointer drag
 * sessions, and cross-window popout utilities.
 *
 * This module has zero dependency on React or any UI framework.
 * React users: see `react-zeugma/react` for `<Zeugma>`, `<PaneTree>`, `<Pane>`,
 * `useZeugma`, `useZeugmaContext`, `usePaneContext`, and `useResizer`.
 */

export {
  generateUniqueId,
  removePane,
  removeTab,
  splitPane,
  insertLeaf,
  addTab,
  updateSplitPercentage,
  findPaneById,
  findPaneContainingTab,
  findTabById,
  updatePaneLock,
  selectTab,
  mergeTab,
  moveTab,
  swapTabs,
  movePaneTabs,
  computeLayout,
  calculateTabDropIndex,
  isValidTreeNode,
} from './tree'

export {
  createFloatingWindow,
  resolveEdgeSnapDrop,
  clampFreePosition,
  computeResizedBounds,
  stepEdgeSnapKeyboard,
  stepFreeKeyboard,
  findFloatingWindow,
  addFloatingWindow,
  removeFloatingWindow,
  updateFloatingWindow,
  focusFloatingWindow,
  areFloatingWindowsEqual,
} from './floating'

export type { EdgeSnapResult, ResizeConstraints } from './floating'

export type { ComputedPane, ComputedSplitter } from './tree'

export type {
  SplitDirection,
  SplitNode,
  PaneNode,
  TreeNode,
  TabDetails,
  UseZeugmaOptions,
  ZeugmaState,
  ZeugmaActions,
  ZeugmaQueries,
  ZeugmaClassNames,
  PopoutPlaceholderProps,
  DragOverlayActiveItem,
  MetadataUpdater,
  TabMetadataMap,
  DragType,
  SplitPosition,
  TabPosition,
  RootSplitFraction,
  RootSplitEdge,
  DropAction,
  FloatingPlacementMode,
  FloatingHorizontalSide,
  FloatingVerticalAlign,
  FloatingResizeDirection,
  FloatingRect,
  FloatingBounds,
  FloatingWindowGeometry,
  FloatingWindowState,
  FloatTabOptions,
  FloatingWindowPatch,
} from './types'

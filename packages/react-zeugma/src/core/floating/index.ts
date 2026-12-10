export {
  DEFAULT_FLOATING_WIDTH,
  DEFAULT_FLOATING_HEIGHT,
  DEFAULT_FLOATING_MIN_WIDTH,
  DEFAULT_FLOATING_MIN_HEIGHT,
  DEFAULT_FLOATING_EDGE_SNAP_THRESHOLD,
  DEFAULT_FLOATING_DRAG_THRESHOLD,
  DEFAULT_FLOATING_KEYBOARD_STEP_PX,
  DEFAULT_FLOATING_KEYBOARD_RATIO_STEP,
  DEFAULT_FLOATING_KEYBOARD_SNAP_RATIO,
  DEFAULT_FLOATING_CASCADE_OFFSET,
  createFloatingWindow,
  resolveEdgeSnapDrop,
  clampFreePosition,
  computeResizedBounds,
  stepEdgeSnapKeyboard,
  stepFreeKeyboard,
} from './geometry'

export type { EdgeSnapResult, ResizeConstraints } from './geometry'

export {
  findFloatingWindow,
  addFloatingWindow,
  removeFloatingWindow,
  updateFloatingWindow,
  focusFloatingWindow,
  areFloatingWindowsEqual,
} from './mutate'

export type FloatingPlacementMode = 'free' | 'edge-snap'

export type FloatingHorizontalSide = 'left' | 'right'

export type FloatingVerticalAlign = 'top' | 'bottom'

export type FloatingResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

export interface FloatingRect {
  left: number
  top: number
  right: number
  bottom: number
  width: number
  height: number
}

export interface FloatingBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface FloatingWindowGeometry {
  /** Free-mode X coordinate in pixels relative to the floating layer container. */
  x?: number
  /** Free-mode Y coordinate in pixels relative to the floating layer container. */
  y?: number
  /** Window width in pixels (used in free mode or when explicitly sized). */
  width?: number
  /** Window height in pixels (used in free mode or when explicitly sized). */
  height?: number
  /** Edge-snap horizontal side ('left' | 'right'). */
  side: FloatingHorizontalSide
  /** Edge-snap vertical alignment ('top' | 'bottom'). */
  vertical: FloatingVerticalAlign
  /**
   * Edge-snap free horizontal ratio (0..1) along the top/bottom axis.
   * `null` means magnetically snapped to `side` ('left' or 'right').
   */
  xRatio: number | null
  /** Whether the floating window is collapsed to its compact bar. */
  isCollapsed: boolean
}

export interface FloatingWindowState extends FloatingWindowGeometry {
  /** Unique identifier for this floating window (defaults to tabId). */
  id: string
  /** The tab/widget ID rendered inside this floating window. */
  tabId: string
  /** Optional per-window placement mode override ('free' | 'edge-snap'). */
  placementMode?: FloatingPlacementMode
  /** Stack order (higher renders on top). */
  zIndex: number
}

export interface FloatTabOptions {
  /** Optional placement mode override for this window ('free' | 'edge-snap'). */
  placementMode?: FloatingPlacementMode
  /** Initial free-mode X coordinate in pixels. */
  x?: number
  /** Initial free-mode Y coordinate in pixels. */
  y?: number
  /** Initial width in pixels. */
  width?: number
  /** Initial height in pixels. */
  height?: number
  /** Initial edge-snap side ('left' | 'right'). Defaults to 'right'. */
  side?: FloatingHorizontalSide
  /** Initial edge-snap vertical alignment ('top' | 'bottom'). Defaults to 'top'. */
  vertical?: FloatingVerticalAlign
  /** Initial edge-snap horizontal ratio (0..1) or null for edge-snapped. */
  xRatio?: number | null
  /** Whether to start collapsed. Defaults to false. */
  isCollapsed?: boolean
  /** Optional tab metadata to register when opening a new floating tab. */
  metadata?: Record<string, unknown>
}

export type FloatingWindowPatch = Partial<FloatingWindowGeometry> & {
  placementMode?: FloatingPlacementMode
}

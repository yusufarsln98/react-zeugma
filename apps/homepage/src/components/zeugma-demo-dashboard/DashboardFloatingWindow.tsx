'use client'

import { ChevronDown, ChevronUp, CornerDownLeft, GripHorizontal, X } from 'lucide-react'
import {
  FloatingWindow,
  FloatingWindowState,
  useFloatingWindowContext,
  useTabMetadata,
} from 'react-zeugma/react'
import { WIDGET_META } from './constants'

const RESIZE_DIRECTIONS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const

function FloatingWindowChrome() {
  const {
    window: win,
    placementMode,
    isCollapsed,
    isFocused,
    dock,
    close,
    toggleCollapsed,
  } = useFloatingWindowContext()

  const metadata = useTabMetadata(win.tabId)
  const meta = WIDGET_META[win.tabId]
  const title =
    (metadata?.title as string | undefined) ||
    (win.tabId.startsWith('empty-widget') ? 'Empty Panel' : meta?.title || win.tabId)

  const collapseIcon =
    placementMode === 'edge-snap' && win.vertical === 'bottom' ? (
      isCollapsed ? (
        <ChevronUp className="w-3 h-3" />
      ) : (
        <ChevronDown className="w-3 h-3" />
      )
    ) : isCollapsed ? (
      <ChevronDown className="w-3 h-3" />
    ) : (
      <ChevronUp className="w-3 h-3" />
    )

  return (
    <>
      <div
        className={`flex items-center justify-between gap-1.5 px-2 h-8 shrink-0 bg-[var(--demo-chrome)] ${
          isCollapsed ? '' : 'border-b border-[var(--demo-line-soft)]'
        }`}
      >
        <FloatingWindow.DragHandle className="flex items-center gap-1.5 min-w-0 flex-1 h-full text-left">
          <GripHorizontal className="w-3 h-3 text-[var(--demo-muted)] shrink-0" />
          {meta?.icon}
          <span className="text-[11px] font-semibold tracking-tight text-[var(--demo-text)] truncate">
            {title}
          </span>
          <span className="ml-auto text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/5 text-[var(--demo-muted)] shrink-0">
            {placementMode === 'edge-snap' ? `${win.vertical}-${win.side}` : 'free'}
          </span>
        </FloatingWindow.DragHandle>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => dock()}
            className="grafana-pane-btn"
            title="Dock back to grid"
          >
            <CornerDownLeft className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={toggleCollapsed}
            className="grafana-pane-btn"
            title={isCollapsed ? 'Expand' : 'Collapse'}
          >
            {collapseIcon}
          </button>

          <button
            type="button"
            onClick={close}
            className="grafana-pane-btn hover:text-[#F2495C]"
            title="Close floating window"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <FloatingWindow.Content className="grafana-panel-body flex-1 min-h-0 overflow-hidden" />
      )}

      {!isCollapsed &&
        RESIZE_DIRECTIONS.map((dir) => (
          <FloatingWindow.ResizeHandle
            key={dir}
            direction={dir}
            className={
              dir === 'se'
                ? 'after:content-[""] after:absolute after:right-1 after:bottom-1 after:w-2 after:h-2 after:border-r-2 after:border-b-2 after:border-white/30 hover:after:border-white/70'
                : undefined
            }
          />
        ))}

      {isFocused && (
        <span className="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-white/20" />
      )}
    </>
  )
}

export function DashboardFloatingWindow({ win }: { win: FloatingWindowState }) {
  return (
    <FloatingWindow
      id={win.tabId}
      defaultWidth={380}
      defaultHeight={320}
      className="rounded-lg border border-[var(--demo-line-strong)] bg-[var(--demo-canvas)]/95 shadow-2xl backdrop-blur-md overflow-hidden"
    >
      <FloatingWindowChrome />
    </FloatingWindow>
  )
}

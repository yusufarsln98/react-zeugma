import React, { useEffect } from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, act, fireEvent, screen } from '@testing-library/react'
import { Zeugma, Pane, FloatingWindow, useZeugma, useFloatingWindowContext } from '../../../index'
import type { TreeNode, ZeugmaController } from '../../../index'

describe('Native Floating Windows — zero-remount lifecycle & modes', () => {
  const initialLayout: TreeNode = {
    type: 'split',
    direction: 'row',
    splitPercentage: 50,
    first: { type: 'pane', id: 'p1', tabIds: ['tab-a'], activeTabId: 'tab-a' },
    second: { type: 'pane', id: 'p2', tabIds: ['tab-b'], activeTabId: 'tab-b' },
  }

  function createHarness(options?: { floatingMode?: 'free' | 'edge-snap' }) {
    const mountCounts: Record<string, number> = {}
    let controllerRef!: ZeugmaController

    const TrackedWidget: React.FC<{ id: string }> = ({ id }) => {
      useEffect(() => {
        mountCounts[id] = (mountCounts[id] ?? 0) + 1
      }, [id])
      return <div data-testid={`widget-${id}`}>Widget {id}</div>
    }

    const FloatingControls: React.FC = () => {
      const ctx = useFloatingWindowContext()
      return (
        <div>
          <FloatingWindow.DragHandle data-testid={`handle-${ctx.window.tabId}`}>
            Drag {ctx.window.tabId}
          </FloatingWindow.DragHandle>
          <button
            type="button"
            data-testid={`collapse-${ctx.window.tabId}`}
            onClick={ctx.toggleCollapsed}
          >
            Collapse
          </button>
          <button type="button" data-testid={`dock-${ctx.window.tabId}`} onClick={() => ctx.dock()}>
            Dock
          </button>
          <button type="button" data-testid={`close-${ctx.window.tabId}`} onClick={ctx.close}>
            Close
          </button>
          {!ctx.isCollapsed && <FloatingWindow.Content />}
          <FloatingWindow.ResizeHandle direction="se" data-testid={`resize-${ctx.window.tabId}`} />
        </div>
      )
    }

    const TestApp: React.FC = () => {
      const controller = useZeugma({
        initialLayout,
        initialMetadata: { 'tab-a': { title: 'Alpha' }, 'tab-b': { title: 'Beta' } },
        floatingMode: options?.floatingMode ?? 'free',
      })
      controllerRef = controller

      return (
        <div style={{ width: 1000, height: 800, position: 'relative' }}>
          <Zeugma
            controller={controller}
            renderPane={(paneId) => (
              <Pane id={paneId}>
                <Pane.Content>{(tab) => <TrackedWidget id={tab.id} />}</Pane.Content>
              </Pane>
            )}
            renderFloatingWindow={(win) => (
              <FloatingWindow id={win.tabId}>
                <FloatingControls />
              </FloatingWindow>
            )}
          />
        </div>
      )
    }

    const utils = render(<TestApp />)
    return { ...utils, mountCounts, getController: () => controllerRef }
  }

  it('floats, collapses, expands, and docks a tiled tab with ZERO widget remounts and preserved metadata', () => {
    const { mountCounts, getController } = createHarness({ floatingMode: 'free' })

    expect(mountCounts['tab-a']).toBe(1)
    expect(mountCounts['tab-b']).toBe(1)
    expect(screen.getByTestId('widget-tab-a')).toBeTruthy()

    // Float tab-a
    act(() => {
      getController().floatTab('tab-a')
    })

    expect(getController().isTabFloating('tab-a')).toBe(true)
    expect(getController().findTabById('tab-a')).toBeNull()
    expect(getController().getTabMetadata('tab-a')).toEqual({ title: 'Alpha' })
    expect(screen.getByTestId('widget-tab-a')).toBeTruthy()
    expect(mountCounts['tab-a']).toBe(1)

    // Collapse floating window — widget stays mounted in hidden portal container
    fireEvent.click(screen.getByTestId('collapse-tab-a'))
    expect(getController().findFloatingWindow('tab-a')?.isCollapsed).toBe(true)
    expect(mountCounts['tab-a']).toBe(1)

    // Expand floating window — still 1 mount
    fireEvent.click(screen.getByTestId('collapse-tab-a'))
    expect(getController().findFloatingWindow('tab-a')?.isCollapsed).toBe(false)
    expect(mountCounts['tab-a']).toBe(1)

    // Dock back into tiled layout — still 1 mount!
    fireEvent.click(screen.getByTestId('dock-tab-a'))
    expect(getController().isTabFloating('tab-a')).toBe(false)
    expect(getController().findTabById('tab-a')).not.toBeNull()
    expect(getController().getTabMetadata('tab-a')).toEqual({ title: 'Alpha' })
    expect(mountCounts['tab-a']).toBe(1)
  })

  it('supports edge-snap mode (top/bottom alignment) and keyboard navigation', () => {
    const { getController } = createHarness({ floatingMode: 'edge-snap' })

    act(() => {
      getController().floatTab('tab-a', { side: 'right', vertical: 'top' })
    })

    const winEl = document.querySelector('[data-floating-window="tab-a"]')
    expect(winEl?.getAttribute('data-floating-mode')).toBe('edge-snap')
    // Resize handles work identically in edge-snap mode
    expect(screen.getByTestId('resize-tab-a')).toBeTruthy()

    // ArrowDown aligns to bottom
    fireEvent.keyDown(screen.getByTestId('handle-tab-a'), { key: 'ArrowDown' })
    expect(getController().findFloatingWindow('tab-a')?.vertical).toBe('bottom')

    // ArrowLeft steps xRatio horizontally
    fireEvent.keyDown(screen.getByTestId('handle-tab-a'), { key: 'ArrowLeft' })
    expect(getController().findFloatingWindow('tab-a')?.xRatio).toBeCloseTo(0.9, 5)
  })

  it('supports switching floatingMode dynamically between free and edge-snap', () => {
    const { getController } = createHarness({ floatingMode: 'free' })

    act(() => {
      getController().floatTab('tab-a')
    })

    expect(
      document.querySelector('[data-floating-window="tab-a"]')?.getAttribute('data-floating-mode'),
    ).toBe('free')
    expect(screen.getByTestId('resize-tab-a')).toBeTruthy()

    act(() => {
      getController().setFloatingMode('edge-snap')
    })

    expect(
      document.querySelector('[data-floating-window="tab-a"]')?.getAttribute('data-floating-mode'),
    ).toBe('edge-snap')
    expect(screen.getByTestId('resize-tab-a')).toBeTruthy()
  })

  it('prunes metadata when closing a floating tab and supports atomic hydrate', () => {
    const onFloatingWindowsChange = vi.fn()
    let controllerRef!: ZeugmaController

    const App: React.FC = () => {
      const controller = useZeugma({
        initialLayout,
        initialMetadata: { 'tab-a': { title: 'Alpha' } },
        onFloatingWindowsChange,
      })
      controllerRef = controller
      return null
    }

    render(<App />)

    act(() => {
      controllerRef.floatTab('tab-a')
    })
    expect(onFloatingWindowsChange).toHaveBeenCalledTimes(1)
    expect(controllerRef.getTabMetadata('tab-a')).toEqual({ title: 'Alpha' })

    act(() => {
      controllerRef.closeFloatingTab('tab-a')
    })
    expect(controllerRef.floatingWindows).toHaveLength(0)
    expect(controllerRef.getTabMetadata('tab-a')).toBeUndefined()

    onFloatingWindowsChange.mockClear()
    act(() => {
      controllerRef.hydrate(
        { type: 'pane', id: 'p2', tabIds: ['tab-b'], activeTabId: 'tab-b' },
        { 'tab-a': { title: 'Hydrated' } },
        [
          {
            id: 'tab-a',
            tabId: 'tab-a',
            side: 'left',
            vertical: 'bottom',
            xRatio: null,
            x: 40,
            y: 40,
            width: 360,
            height: 480,
            isCollapsed: false,
            zIndex: 1,
          },
        ],
      )
    })

    // Silent hydrate does not fire change callbacks
    expect(onFloatingWindowsChange).not.toHaveBeenCalled()
    expect(controllerRef.isTabFloating('tab-a')).toBe(true)
    expect(controllerRef.getTabMetadata('tab-a')).toEqual({ title: 'Hydrated' })
  })
})

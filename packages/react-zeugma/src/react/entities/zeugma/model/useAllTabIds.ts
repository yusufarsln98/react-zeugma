import { useMemo } from 'react'
import type { FloatingWindowState, TreeNode } from '../../../shared'

export function collectAllTabIds(
  layout: TreeNode | null,
  floatingWindows?: readonly FloatingWindowState[],
): string[] {
  const ids = new Set<string>()
  function traverse(node: TreeNode | null) {
    if (!node) return
    if (node.type === 'pane') {
      node.tabIds.forEach((tabId) => {
        ids.add(tabId)
      })
    } else if (node.type === 'split') {
      traverse(node.first)
      traverse(node.second)
    }
  }
  traverse(layout)
  if (floatingWindows) {
    for (const win of floatingWindows) {
      ids.add(win.tabId)
    }
  }
  return Array.from(ids).sort()
}

export function useAllTabIds(
  layout: TreeNode | null,
  floatingWindows?: readonly FloatingWindowState[],
): string[] {
  return useMemo(() => collectAllTabIds(layout, floatingWindows), [layout, floatingWindows])
}

import { nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useVueFlow } from '@vue-flow/core'
import { useFlowStore } from '../stores/flowStore'

const queues = new WeakMap()

export function useMediaLayout(props) {
  const flow = useVueFlow()
  const store = useFlowStore()
  let disposed = false
  onBeforeUnmount(() => { disposed = true })
  onMounted(() => { if (props.data?.src) refreshNodeInternals() })

  function refreshNodeInternals() {
    if (disposed) return
    let batch = queues.get(flow)
    if (!batch) {
      batch = new Map()
      queues.set(flow, batch)
      nextTick(async () => {
        queues.delete(flow)
        const activeIds = () => [...batch.keys()].filter(id => batch.get(id)())
        const ids = activeIds()
        if (!ids.length) return
        flow.updateNodeInternals(ids)
        await nextTick()
        store.syncMediaDimensions(activeIds(), flow.getNodes.value)
      })
    }
    batch.set(props.id, () => !disposed)
  }
  return { getNodes: flow.getNodes, refreshNodeInternals }
}

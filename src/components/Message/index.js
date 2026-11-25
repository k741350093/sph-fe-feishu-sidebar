import { h, createApp, reactive } from 'vue'
import MessageComponent from './Message.vue'

const DEFAULT_DURATION = 2200
const CLOSE_DELAY = 220
const BASE_OFFSET = 20
const MESSAGE_GAP = 12
const DEFAULT_HEIGHT = 52
const BASE_Z_INDEX = 3000

const instances = []

const normalizeMessage = (payload) => {
  if (typeof payload === 'string') {
    return { title: '', message: payload }
  }
  return {
    title: payload?.title || '',
    message: payload?.message || ''
  }
}

const syncOffsets = () => {
  let currentOffset = BASE_OFFSET
  instances.forEach((item) => {
    item.state.offset = currentOffset
    currentOffset += item.height + MESSAGE_GAP
  })
}

const removeInstance = (instance) => {
  const index = instances.findIndex((item) => item.id === instance.id)
  if (index === -1) return

  if (instance.timer) clearTimeout(instance.timer)

  instances.splice(index, 1)
  syncOffsets()

  instance.state.visible = false
  window.setTimeout(() => {
    instance.app.unmount()
    instance.container.remove()
  }, CLOSE_DELAY)
}

const showMessage = (type, payload) => {
  const normalized = normalizeMessage(payload)
  if (!normalized.message) return

  const container = document.createElement('div')
  document.body.appendChild(container)

  const state = reactive({
    visible: false,
    title: normalized.title,
    message: normalized.message,
    type,
    offset: BASE_OFFSET,
    zIndex: BASE_Z_INDEX + instances.length
  })

  const instance = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    state,
    container,
    height: DEFAULT_HEIGHT,
    timer: null,
    app: null
  }

  // createApp 保证响应式变化能驱动组件重新渲染
  const app = createApp({
    setup() {
      return () =>
        h(MessageComponent, {
          visible: state.visible,
          title: state.title,
          message: state.message,
          type: state.type,
          offset: state.offset,
          zIndex: state.zIndex
        })
    }
  })

  instance.app = app
  app.mount(container)

  // 测量实际高度（opacity:0 时元素仍参与布局）
  const el = container.firstElementChild
  if (el) {
    instance.height = el.offsetHeight || DEFAULT_HEIGHT
  }

  instances.push(instance)
  syncOffsets()

  // 下一帧触发入场动画
  requestAnimationFrame(() => {
    state.visible = true
  })

  instance.timer = window.setTimeout(() => {
    removeInstance(instance)
  }, DEFAULT_DURATION)
}

export const message = {
  success: (payload) => showMessage('success', payload),
  warning: (payload) => showMessage('warning', payload),
  error: (payload) => showMessage('error', payload),
  info: (payload) => showMessage('info', payload)
}

export const confirmDialog = (text) => window.confirm(text)

export default message

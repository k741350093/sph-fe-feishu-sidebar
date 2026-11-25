<template>
  <div 
    class="base-collapse"
    :data-border="border"
    :data-shadow="shadow"
  >
    <!-- 单个折叠面板模式 -->
    <div 
      v-if="!multiple" 
      class="collapse-item"
      :class="{
        'is-active': isExpanded,
        'is-disabled': disabled
      }"
    >
      <div 
        class="collapse-header"
        @click="handleToggle"
        :class="{ 'is-clickable': !disabled }"
      >
        <div class="collapse-title">
          <slot name="title">
            <span class="title-text">{{ title }}</span>
          </slot>
        </div>
        <div class="collapse-arrow" :class="{ 'is-expanded': isExpanded }">
          <slot name="arrow">
            <svg class="arrow-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </slot>
        </div>
      </div>
      <div 
        class="collapse-content"
        :class="{ 'is-expanded': isExpanded }"
        :style="contentStyle"
        ref="contentRef"
      >
        <div class="collapse-content-inner">
          <slot>
            {{ content }}
          </slot>
        </div>
      </div>
    </div>

    <!-- 多个折叠面板模式 -->
    <div v-else class="collapse-group">
      <div 
        v-for="(item, index) in items"
        :key="item.key || index"
        class="collapse-item"
        :class="{
          'is-active': expandedItems.includes(item.key || index),
          'is-disabled': item.disabled
        }"
      >
        <div 
          class="collapse-header"
          @click="handleItemToggle(item.key || index, item.disabled)"
          :class="{ 'is-clickable': !item.disabled }"
        >
          <div class="collapse-title">
            <slot name="item-title" :item="item" :index="index">
              <span class="title-text">{{ item.title }}</span>
            </slot>
          </div>
          <div 
            class="collapse-arrow" 
            :class="{ 'is-expanded': expandedItems.includes(item.key || index) }"
          >
            <slot name="item-arrow" :item="item" :index="index">
              <svg class="arrow-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m9 6 6 6-6 6" />
            </svg>
            </slot>
          </div>
        </div>
        <div 
          class="collapse-content"
          :class="{ 'is-expanded': expandedItems.includes(item.key || index) }"
          :ref="el => setContentRef(el, index)"
        >
          <div class="collapse-content-inner">
            <slot name="item-content" :item="item" :index="index">
              {{ item.content }}
            </slot>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, watch, onMounted, onBeforeUnmount } from 'vue'

// 定义props
const props = defineProps({
  // 单个面板模式的标题
  title: {
    type: String,
    default: ''
  },
  // 单个面板模式的内容
  content: {
    type: String,
    default: ''
  },
  // 是否展开（单个面板模式）
  modelValue: {
    type: Boolean,
    default: false
  },
  // 是否禁用
  disabled: {
    type: Boolean,
    default: false
  },
  // 多个面板数据
  items: {
    type: Array,
    default: () => []
  },
  // 是否为多面板模式
  multiple: {
    type: Boolean,
    default: false
  },
  // 多面板模式下的展开项（可以是数组支持多个展开）
  expandedKeys: {
    type: Array,
    default: () => []
  },
  // 是否手风琴模式（一次只能展开一个）
  accordion: {
    type: Boolean,
    default: false
  },
  // 动画持续时间
  animationDuration: {
    type: Number,
    default: 300
  },
  // 是否显示边框
  border: {
    type: Boolean,
    default: true
  },
  // 是否显示阴影
  shadow: {
    type: Boolean,
    default: false
  }
})

// 定义事件
const emit = defineEmits(['update:modelValue', 'update:expandedKeys', 'change', 'item-change'])

// 响应式数据
const contentRef = ref(null)
const contentRefs = ref([])
const isExpanded = ref(props.modelValue)
const expandedItems = ref([...props.expandedKeys])

// 计算属性
const contentStyle = computed(() => ({
  '--animation-duration': `${props.animationDuration}ms`
}))

// 设置内容引用
const setContentRef = (el, index) => {
  if (el) {
    contentRefs.value[index] = el
  }
}

// 单个面板切换
const handleToggle = () => {
  if (props.disabled) return
  
  isExpanded.value = !isExpanded.value
  emit('update:modelValue', isExpanded.value)
  emit('change', isExpanded.value)
  
  nextTick(() => {
    updateContentHeight()
  })
}

// 多面板项切换
const handleItemToggle = (key, disabled) => {
  if (disabled) return
  
  const index = expandedItems.value.indexOf(key)
  let newExpandedItems = [...expandedItems.value]
  
  if (index > -1) {
    // 收起
    newExpandedItems.splice(index, 1)
  } else {
    // 展开
    if (props.accordion) {
      // 手风琴模式，关闭其他项
      newExpandedItems = [key]
    } else {
      newExpandedItems.push(key)
    }
  }
  
  expandedItems.value = newExpandedItems
  emit('update:expandedKeys', newExpandedItems)
  emit('item-change', key, newExpandedItems)
  
  nextTick(() => {
    updateContentHeight()
  })
}

// 更新内容高度（用于动画）
const updateContentHeight = () => {
  if (!props.multiple && contentRef.value) {
    const content = contentRef.value
    const inner = content.querySelector('.collapse-content-inner')
    if (inner) {
      content.style.setProperty('--content-height', `${inner.scrollHeight}px`)
    }
  } else if (props.multiple && contentRefs.value.length > 0) {
    contentRefs.value.forEach(content => {
      if (content) {
        const inner = content.querySelector('.collapse-content-inner')
        if (inner) {
          content.style.setProperty('--content-height', `${inner.scrollHeight}px`)
        }
      }
    })
  }
}

// 监听props变化
watch(() => props.modelValue, (newVal) => {
  isExpanded.value = newVal
  nextTick(() => {
    updateContentHeight()
  })
})

watch(() => props.expandedKeys, (newVal) => {
  expandedItems.value = [...newVal]
  nextTick(() => {
    updateContentHeight()
  })
})

// 组件挂载后更新高度
onMounted(() => {
  nextTick(() => {
    updateContentHeight()
  })
})

// 使用 MutationObserver 监听内容变化
let observer = null

const setupContentObserver = () => {
  if (typeof window === 'undefined') return
  
  const observeContent = (content) => {
    if (!content) return
    
    const inner = content.querySelector('.collapse-content-inner')
    if (!inner) return
    
    // 创建观察器实例
    const mutationObserver = new MutationObserver(() => {
      // 延迟更新高度，确保DOM完全更新
      setTimeout(() => {
        updateContentHeight()
      }, 10)
    })
    
    // 观察配置
    const config = {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class']
    }
    
    // 开始观察
    mutationObserver.observe(inner, config)
    
    return mutationObserver
  }
  
  if (!props.multiple && contentRef.value) {
    observer = observeContent(contentRef.value)
  } else if (props.multiple && contentRefs.value.length > 0) {
    const observers = []
    contentRefs.value.forEach(content => {
      const obs = observeContent(content)
      if (obs) observers.push(obs)
    })
    observer = observers
  }
}

// 清理观察器
const cleanupObserver = () => {
  if (observer) {
    if (Array.isArray(observer)) {
      observer.forEach(obs => obs.disconnect())
    } else {
      observer.disconnect()
    }
    observer = null
  }
}

// 在展开后设置观察器
watch(isExpanded, (newVal) => {
  if (newVal) {
    nextTick(() => {
      setupContentObserver()
    })
  } else {
    cleanupObserver()
  }
})

// 在多面板展开后设置观察器
watch(expandedItems, () => {
  nextTick(() => {
    cleanupObserver()
    setupContentObserver()
  })
})

// 组件卸载前清理观察器
onBeforeUnmount(() => {
  cleanupObserver()
})

// 暴露方法
defineExpose({
  toggle: handleToggle,
  expand: () => {
    if (!props.multiple) {
      isExpanded.value = true
      emit('update:modelValue', true)
      emit('change', true)
    }
  },
  collapse: () => {
    if (!props.multiple) {
      isExpanded.value = false
      emit('update:modelValue', false)
      emit('change', false)
    }
  },
  expandAll: () => {
    if (props.multiple && !props.accordion) {
      const allKeys = props.items.map((item, index) => item.key || index)
      expandedItems.value = allKeys
      emit('update:expandedKeys', allKeys)
    }
  },
  collapseAll: () => {
    if (props.multiple) {
      expandedItems.value = []
      emit('update:expandedKeys', [])
    }
  },
  // 手动更新内容高度
  updateHeight: () => {
    nextTick(() => {
      updateContentHeight()
    })
  }
})
</script>

<style scoped>
.base-collapse {
  width: 100%;
}

.collapse-item {
  border-radius: 8px;
  overflow: hidden;
  transition: all var(--animation-duration, 300ms) ease;
  margin-bottom: 8px;
}

.collapse-item:last-child {
  margin-bottom: 0;
}

.collapse-item.is-active {
  background-color: #f8f9fa;
}

.collapse-item.is-disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 边框样式 */
.base-collapse[data-border="true"] .collapse-item {
  border: 1px solid #e5e5e5;
}

/* 阴影样式 */
.base-collapse[data-shadow="true"] .collapse-item {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 多面板组模式边框控制 */
.base-collapse[data-border="false"] .collapse-group .collapse-item {
  border: none;
}

.collapse-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background-color: #ffffff;
  transition: all var(--animation-duration, 300ms) ease;
  user-select: none;
  border-bottom: 1px solid transparent;
}

.collapse-header.is-clickable {
  cursor: pointer;
}

.collapse-header.is-clickable:hover {
  background-color: #f5f5f5;
}

.collapse-item.is-active .collapse-header {
  border-bottom-color: #e5e5e5;
  background-color: #fafafa;
}

.collapse-title {
  flex: 1;
  display: flex;
  align-items: center;
}

.title-text {
  font-size: 16px;
  font-weight: 500;
  color: #333333;
  line-height: 1.5;
}

.collapse-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  transition: transform var(--animation-duration, 300ms) ease;
}

.collapse-arrow.is-expanded {
  transform: rotate(90deg);
}

.arrow-icon {
  color: #666666;
}

.collapse-content {
  background-color: #ffffff;
  overflow: hidden;
  transition: max-height var(--animation-duration, 300ms) ease;
  max-height: 0;
}

.collapse-content.is-expanded {
  max-height: var(--content-height, auto);
}

.collapse-content-inner {
  padding: 20px;
  line-height: 1.6;
}

/* 多面板组模式 */
.collapse-group .collapse-item {
  border: 1px solid #e5e5e5;
  margin-bottom: 0;
  border-radius: 0;
}

.collapse-group .collapse-item:first-child {
  border-top-left-radius: 8px;
  border-top-right-radius: 8px;
}

.collapse-group .collapse-item:last-child {
  border-bottom-left-radius: 8px;
  border-bottom-right-radius: 8px;
}

.collapse-group .collapse-item + .collapse-item {
  border-top: none;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .collapse-header {
    padding: 14px 16px;
  }
  
  .collapse-content-inner {
    padding: 16px;
  }
  
  .title-text {
    font-size: 15px;
  }
}

@media (max-width: 480px) {
  .collapse-header {
    padding: 12px 14px;
  }
  
  .collapse-content-inner {
    padding: 14px;
  }
  
  .title-text {
    font-size: 14px;
  }
  
}

/* 自定义CSS变量支持 */
.base-collapse {
  --collapse-bg: #ffffff;
  --collapse-border: #e5e5e5;
  --collapse-header-bg: #ffffff;
  --collapse-header-hover-bg: #f5f5f5;
  --collapse-title-color: #333333;
  --collapse-content-color: #666666;
  --collapse-arrow-color: #666666;
}

/* 暗色主题支持 */
@media (prefers-color-scheme: dark) {
  .base-collapse {
    --collapse-bg: #1a1a1a;
    --collapse-border: #333333;
    --collapse-header-bg: #1a1a1a;
    --collapse-header-hover-bg: #2a2a2a;
    --collapse-title-color: #ffffff;
    --collapse-content-color: #cccccc;
    --collapse-arrow-color: #cccccc;
  }
  
  .collapse-header {
    background-color: var(--collapse-header-bg);
  }
  
  .collapse-header.is-clickable:hover {
    background-color: var(--collapse-header-hover-bg);
  }
  
  .collapse-content {
    background-color: var(--collapse-bg);
  }
  
  .title-text {
    color: var(--collapse-title-color);
  }
  
  .collapse-content-inner {
    color: var(--collapse-content-color);
  }
  
  .arrow-icon {
    color: var(--collapse-arrow-color);
  }
}
</style>

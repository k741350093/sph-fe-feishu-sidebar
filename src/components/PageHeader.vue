<template>
  <header class="page-header">
    <div class="page-header__main">
      <button v-if="onBack" class="page-header__back" type="button" aria-label="返回" @click="onBack">
        <svg class="page-header__back-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M15 18L9 12L15 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"
            stroke-linejoin="round" />
        </svg>
      </button>

      <div class="page-header__heading">
        <div class="page-header__title">
          <slot name="title">{{ title }}</slot>
        </div>
        <div v-if="subTitle || $slots.subTitle" class="page-header__subtitle">
          <slot name="subTitle">{{ subTitle }}</slot>
        </div>
      </div>
    </div>

    <div v-if="$slots.extra" class="page-header__extra">
      <slot name="extra" />
    </div>
  </header>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  subTitle: { type: String, default: '' },
  onBack: { type: Function, default: null },
});
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 48px;
  padding: 8px var(--page-padding);
  border-top: 1px solid #e5e7eb;
  background: #fff;
  box-sizing: border-box;
}

.page-header__main {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.page-header__back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 32px;
  height: 32px;
  line-height: 20px;
  padding: 0;
  border: 0;
  border-radius: var(--radius);
  color: #4b5563;
  background: transparent;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.page-header__back-icon {
  display: block;
  width: 20px;
  height: 20px;
}

.page-header__back:hover {
  color: #1f2329;
  background: rgba(31, 35, 41, 0.08);
}

.page-header__heading {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  min-width: 0;
  height: 32px;
}

.page-header__title {
  font-size: 16px;
  font-weight: 500;
  color: #1f2329;
  line-height: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-header__subtitle {
  font-size: 12px;
  color: #6b7280;
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-header__extra {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex: 0 0 auto;
}
</style>
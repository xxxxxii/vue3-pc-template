<template>
  <div class="big-screen-display">
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="!currentScreen" class="empty">暂无已发布且已启用的大屏</div>
    <div v-else class="screen-container" :class="templateLayoutClass" :style="screenStyle">
      <div v-for="(zone, index) in currentScreen.zones" :key="index" class="screen-zone" :style="getZoneStyle(zone)">
        <div v-for="(comp, compIndex) in zone.components" :key="compIndex" class="screen-component">
          <template v-if="comp.isPreset">
            <div class="component-placeholder">
              <span>{{ comp.label }}</span>
            </div>
          </template>
          <template v-else>
            <component v-if="comp.component" :is="comp.component" />
            <div v-else class="component-placeholder">
              <span>{{ comp.label || '未加载组件' }}</span>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, shallowRef } from 'vue'

const loading = ref(true)
const screenList = ref([])
const currentScreen = ref(null)
const customComponentMap = shallowRef({})

const loadCustomComponents = async () => {
  try {
    const module = await import('./test.vue')
    customComponentMap.value = { test: module.default }
  } catch (error) {
    console.error('加载展示页自定义组件失败:', error)
    customComponentMap.value = {}
  }
}

const normalizeComponent = (component) => {
  if (!component || typeof component !== 'object') return component
  const normalized = { ...component }
  if (!normalized.isPreset && normalized.name && customComponentMap.value[normalized.name]) {
    normalized.component = customComponentMap.value[normalized.name]
  }
  return normalized
}

const normalizeZones = (zones = []) => {
  if (!Array.isArray(zones)) return []
  return zones.map((zone) => ({
    ...zone,
    components: Array.isArray(zone.components)
      ? zone.components.map((component) => normalizeComponent(component))
      : [],
    props: {
      title: '',
      background: '#1a1a2e',
      dataSource: 'mock',
      ...(zone.props || {})
    }
  }))
}

const loadScreens = async () => {
  try {
    await loadCustomComponents()

    const response = await fetch('/screens.json')
    if (!response.ok) throw new Error('load failed')
    const data = await response.json()
    const screens = Array.isArray(data) ? data : []
    const enabledScreens = screens.filter((screen) => {
      const isPublished = Boolean(screen.published)
      const isEnabled = screen.enabled !== false
      return isPublished && isEnabled
    })

    const mainScreen = enabledScreens.find((screen) => Boolean(screen.isMainScreen))

    screenList.value = enabledScreens.map((screen) => ({
      ...screen,
      zones: normalizeZones(screen.zones)
    }))

    currentScreen.value = mainScreen
      ? { ...mainScreen, zones: normalizeZones(mainScreen.zones) }
      : screenList.value[0] || null
  } catch (error) {
    console.error('加载大屏展示数据失败:', error)
    screenList.value = []
    currentScreen.value = null
  } finally {
    loading.value = false
  }
}

const templateLayoutClass = computed(() => {
  const template = currentScreen.value?.template || 'two-column'
  return `layout-${template}`
})

const screenStyle = computed(() => ({
  width: `${currentScreen.value?.screenWidth || 1920}px`,
  height: `${currentScreen.value?.screenHeight || 1080}px`,
  background: '#0a0a0a'
}))

const getZoneStyle = (zone) => ({
  background: zone.props?.background || '#1a1a2e'
})

onMounted(() => {
  loadScreens()
})
</script>

<style scoped lang="scss">
.big-screen-display {
  // height: calc(100vh - 84px);
  background: #0a0a0a;
  color: #fff;
  // padding: 16px;
  overflow: auto;
}

.loading,
.empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  font-size: 18px;
  color: #ccc;
}

.screen-container {
  margin: 0 auto;
  gap: 16px;
  padding: 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  &.layout-two-column,
  &.layout-three-column,
  &.layout-left-main {
    flex-direction: row;
  }

  &.layout-two-column {
    .screen-zone {
      flex: 1;
    }
  }

  &.layout-three-column {
    .screen-zone {
      flex: 1;
    }
  }

  &.layout-left-main {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    grid-template-rows: repeat(2, minmax(0, 1fr));
    align-items: stretch;

    .screen-zone:nth-child(1) {
      grid-row: span 2;
      // min-height: 100%;
    }

    .screen-zone:nth-child(2),
    .screen-zone:nth-child(3) {
      min-height: 0;
    }
  }

  &.layout-dashboard,
  &.layout-four-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
  }

  &.layout-dashboard {
    .screen-zone:nth-child(4) {
      grid-column: span 2;
    }
  }
}

.screen-zone {
  min-height: 160px;
  border-radius: 8px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow: hidden;
}

.screen-component {
  flex: 1;
}

.component-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  border: 1px dashed #666;
  border-radius: 6px;
  color: #ccc;
}
</style>

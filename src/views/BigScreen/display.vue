<template>
  <div class="big-screen-display">
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="!currentScreen" class="empty">暂无已发布且已启用的大屏</div>
    <div v-else class="screen-container" :class="templateLayoutClass" :style="screenStyle">
      <div class="screen-header" :class="{ 'no-padding': headerZone.config.noPadding }" :style="headerDisplayStyle">
        <template v-if="headerZone.component">
          <div class="screen-component">
            <template v-if="headerZone.component.isPreset">
              <div class="component-placeholder">
                <span>{{ headerZone.component.label }}</span>
              </div>
            </template>
            <template v-else>
              <component v-if="headerZone.component.component" :is="headerZone.component.component" />
              <div v-else class="component-placeholder">
                <span>{{ headerZone.component.label || '未加载组件' }}</span>
              </div>
            </template>
          </div>
        </template>
      </div>
      <div class="screen-body">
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

const defaultHeaderConfig = { noPadding: false, heightMode: 'auto', height: 120 }

const headerZone = computed(() => {
  if (!currentScreen.value?.headerZone) {
    return { component: null, config: { ...defaultHeaderConfig } }
  }
  const config = { ...defaultHeaderConfig, ...(currentScreen.value.headerZone.config || {}) }
  // 支持新的单组件模式和旧的数组模式
  if (currentScreen.value.headerZone.component) {
    return { component: normalizeComponent(currentScreen.value.headerZone.component), config }
  }
  if (Array.isArray(currentScreen.value.headerZone.components) && currentScreen.value.headerZone.components.length > 0) {
    return { component: normalizeComponent(currentScreen.value.headerZone.components[0]), config }
  }
  return { component: null, config }
})

const headerDisplayStyle = computed(() => {
  const style = {}
  if (headerZone.value.config.heightMode === 'fixed' && headerZone.value.config.height) {
    style.height = headerZone.value.config.height + 'px'
  }
  return style
})

const getZoneStyle = (zone) => ({
  background: zone.props?.background || '#1a1a2e'
})

onMounted(() => {
  loadScreens()
})
</script>

<style scoped lang="scss">
.big-screen-display {
  background: #0a0a0a;
  color: #fff;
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
  padding-top: 0;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.screen-header {
  background: #16213e;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  width: 100%;
  gap: 16px;

  &.no-padding {
    padding: 0;
    border-radius: 0;
    margin-left: -16px;
    margin-right: -16px;
    width: calc(100% + 32px);
  }
}

.screen-body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.layout-two-column .screen-body {
  display: flex;
  gap: 16px;
  height: 100%;
}

.layout-two-column .screen-zone {
  flex: 1;
  min-height: 0;
}

.layout-three-column .screen-body {
  display: flex;
  gap: 16px;
  height: 100%;
}

.layout-three-column .screen-zone {
  flex: 1;
  min-height: 0;
}

.layout-left-main .screen-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 16px;
  height: 100%;
}

.layout-left-main .screen-zone:nth-child(1) {
  grid-row: span 2;
}

.layout-dashboard .screen-body {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  gap: 16px;
  height: 100%;
}

.layout-dashboard .screen-zone:nth-child(4) {
  grid-column: span 2;
}

.layout-four-grid .screen-body {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  gap: 16px;
  height: 100%;
}

.screen-zone {
  min-height: 0;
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

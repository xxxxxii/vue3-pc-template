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
        <!-- two-column / three-column: 所有区域在一排 -->
        <template v-if="templateType === 'two-column' || templateType === 'three-column'">
          <div
            v-for="(zone, index) in zones"
            :key="index"
            class="screen-zone"
            :style="getZoneStyle(zone)"
          >
            <zone-components :zone="zone" />
          </div>
        </template>

        <!-- left-main: 左侧区域跨两行，右侧两个区域垂直排列 -->
        <template v-else-if="templateType === 'left-main'">
          <div class="screen-zone" :style="getZoneStyle(zones[0], 1)">
            <zone-components :zone="zones[0]" />
          </div>
          <div class="screen-column">
            <div class="screen-zone" :style="getZoneStyle(zones[1], 2)">
              <zone-components :zone="zones[1]" />
            </div>
            <div class="screen-zone" :style="getZoneStyle(zones[2], 2)">
              <zone-components :zone="zones[2]" />
            </div>
          </div>
        </template>

        <!-- dashboard: 第一排3个区域，第二排1个跨2列的区域 -->
        <template v-else-if="templateType === 'dashboard'">
          <div class="screen-row">
            <div class="screen-zone" :style="getZoneStyle(zones[0])">
              <zone-components :zone="zones[0]" />
            </div>
            <div class="screen-zone" :style="getZoneStyle(zones[1])">
              <zone-components :zone="zones[1]" />
            </div>
            <div class="screen-zone" :style="getZoneStyle(zones[2])">
              <zone-components :zone="zones[2]" />
            </div>
          </div>
          <div class="screen-row">
            <div class="screen-zone" :style="getZoneStyle(zones[3])">
              <zone-components :zone="zones[3]" />
            </div>
          </div>
        </template>

        <!-- four-grid: 两排，每排2个区域 -->
        <template v-else-if="templateType === 'four-grid'">
          <div class="screen-row">
            <div class="screen-zone" :style="getZoneStyle(zones[0])">
              <zone-components :zone="zones[0]" />
            </div>
            <div class="screen-zone" :style="getZoneStyle(zones[1])">
              <zone-components :zone="zones[1]" />
            </div>
          </div>
          <div class="screen-row">
            <div class="screen-zone" :style="getZoneStyle(zones[2])">
              <zone-components :zone="zones[2]" />
            </div>
            <div class="screen-zone" :style="getZoneStyle(zones[3])">
              <zone-components :zone="zones[3]" />
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, shallowRef, h } from 'vue'

const loading = ref(true)
const screenList = ref([])
const currentScreen = ref(null)
const customComponentMap = shallowRef({})

// 组件宽度配置映射（组件名 -> 固定宽度，不设置则按默认100%展示）
const componentWidthMap = {
  testWidth: 200,
}

const loadCustomComponents = async () => {
  const componentMap = {}

  // 使用import.meta.glob动态发现所有.vue文件（排除index和display）
  const modules = import.meta.glob('./*.vue')

  for (const path in modules) {
    const fileName = path.replace(/^\.\//, '').replace(/\.vue$/, '')
    if (fileName === 'index' || fileName === 'display') continue

    try {
      const module = await modules[path]()
      componentMap[fileName] = module.default
    } catch (error) {
      console.error(`加载展示页组件 ${fileName} 失败:`, error)
    }
  }

  customComponentMap.value = componentMap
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

const templateType = computed(() => currentScreen.value?.template || 'two-column')

const templateLayoutClass = computed(() => {
  const template = currentScreen.value?.template || 'two-column'
  return `layout-${template}`
})

const zones = computed(() => currentScreen.value?.zones || [])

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

// 获取区域内组件的固定宽度（取最大值）
const getZoneFixedWidth = (zone) => {
  if (!zone || !zone.components || zone.components.length === 0) return 0
  return zone.components.reduce((max, comp) => {
    const w = comp.width || componentWidthMap[comp.name] || 0
    return w > max ? w : max
  }, 0)
}

// 获取区域样式（根据组件宽度自适应区域宽度）
// defaultFlex: 没有固定宽度时的默认flex值
const getZoneStyle = (zone, defaultFlex = 1) => {
  const style = { background: zone?.props?.background || '#1a1a2e' }
  const fixedWidth = getZoneFixedWidth(zone)
  if (fixedWidth) {
    style.width = fixedWidth + 'px'
    style.flex = 'none'
  } else {
    style.flex = defaultFlex
  }
  return style
}

// 区域内组件渲染函数
const ZoneComponents = {
  props: { zone: { type: Object, default: () => ({}) } },
  setup(props) {
    return () => {
      const zone = props.zone
      if (!zone || !zone.components || zone.components.length === 0) return null
      return zone.components.map((comp, compIndex) =>
        h('div', { class: 'screen-component', key: compIndex }, [
          comp.isPreset
            ? h('div', { class: 'component-placeholder' }, [h('span', comp.label)])
            : comp.component
              ? h(comp.component)
              : h('div', { class: 'component-placeholder' }, [h('span', comp.label || '未加载组件')])
        ])
      )
    }
  }
}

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
  gap: 16px;
}

// two-column / three-column: 所有区域在一排
.layout-two-column .screen-body,
.layout-three-column .screen-body {
  display: flex;
  height: 100%;
}

// left-main: 左侧跨两行 + 右侧垂直排列
.layout-left-main .screen-body {
  display: flex;
  height: 100%;
}

.layout-left-main .screen-column {
  flex: 2;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
}

// dashboard / four-grid: 多排布局
.layout-dashboard .screen-body,
.layout-four-grid .screen-body {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.screen-row {
  display: flex;
  flex: 1;
  gap: 16px;
  min-height: 0;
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

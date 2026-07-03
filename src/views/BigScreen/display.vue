<template>
  <div class="big-screen-display">
    <div v-if="loading" class="loading">加载中...</div>
    <div v-else-if="!currentScreen" class="empty">暂无已发布且已启用的大屏</div>
    <div v-else class="screen-container" :class="templateLayoutClass" :style="screenStyle">
      <div class="screen-header" :class="{ 'no-padding': headerZone.config.noPadding }" :style="headerDisplayStyle">
        <template v-if="headerZone.component">
          <div class="screen-component">
            <component v-if="headerZone.component.component" :is="headerZone.component.component" :title="headerZone.component.label" :dataSource="headerZone.component.dataSource || { type: 'mock' }" :data="headerZone.component.data || null" />
            <div v-else class="component-placeholder">
              <span>{{ headerZone.component.label || '未加载组件' }}</span>
            </div>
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
            :data-navigate="zone.props?.navigateTo?.screenId || undefined"
            @click="handleZoneClick(zone)"
          >
            <zone-components :zone="zone" @component-click="(data) => handleComponentClick(data.comp, zone, data)" />
          </div>
        </template>

        <!-- left-main: 左侧区域跨两行，右侧两个区域垂直排列 -->
        <template v-else-if="templateType === 'left-main'">
          <div class="screen-zone" :style="getZoneStyle(zones[0], 1)" :data-navigate="zones[0]?.props?.navigateTo?.screenId || undefined" @click="handleZoneClick(zones[0])">
            <zone-components :zone="zones[0]" @component-click="(data) => handleComponentClick(data.comp, zones[0], data)" />
          </div>
          <div class="screen-column">
            <div class="screen-zone" :style="getZoneStyle(zones[1], 2)" :data-navigate="zones[1]?.props?.navigateTo?.screenId || undefined" @click="handleZoneClick(zones[1])">
              <zone-components :zone="zones[1]" @component-click="(data) => handleComponentClick(data.comp, zones[1], data)" />
            </div>
            <div class="screen-zone" :style="getZoneStyle(zones[2], 2)" :data-navigate="zones[2]?.props?.navigateTo?.screenId || undefined" @click="handleZoneClick(zones[2])">
              <zone-components :zone="zones[2]" @component-click="(data) => handleComponentClick(data.comp, zones[2], data)" />
            </div>
          </div>
        </template>

        <!-- dashboard: 第一排3个区域，第二排1个跨2列的区域 -->
        <template v-else-if="templateType === 'dashboard'">
          <div class="screen-row">
            <div class="screen-zone" :style="getZoneStyle(zones[0])" :data-navigate="zones[0]?.props?.navigateTo?.screenId || undefined" @click="handleZoneClick(zones[0])">
              <zone-components :zone="zones[0]" @component-click="(data) => handleComponentClick(data.comp, zones[0], data)" />
            </div>
            <div class="screen-zone" :style="getZoneStyle(zones[1])" :data-navigate="zones[1]?.props?.navigateTo?.screenId || undefined" @click="handleZoneClick(zones[1])">
              <zone-components :zone="zones[1]" @component-click="(data) => handleComponentClick(data.comp, zones[1], data)" />
            </div>
            <div class="screen-zone" :style="getZoneStyle(zones[2])" :data-navigate="zones[2]?.props?.navigateTo?.screenId || undefined" @click="handleZoneClick(zones[2])">
              <zone-components :zone="zones[2]" @component-click="(data) => handleComponentClick(data.comp, zones[2], data)" />
            </div>
          </div>
          <div class="screen-row">
            <div class="screen-zone" :style="getZoneStyle(zones[3])" :data-navigate="zones[3]?.props?.navigateTo?.screenId || undefined" @click="handleZoneClick(zones[3])">
              <zone-components :zone="zones[3]" @component-click="(data) => handleComponentClick(data.comp, zones[3], data)" />
            </div>
          </div>
        </template>

        <!-- four-grid: 两排，每排2个区域 -->
        <template v-else-if="templateType === 'four-grid'">
          <div class="screen-row">
            <div class="screen-zone" :style="getZoneStyle(zones[0])" :data-navigate="zones[0]?.props?.navigateTo?.screenId || undefined" @click="handleZoneClick(zones[0])">
              <zone-components :zone="zones[0]" @component-click="(data) => handleComponentClick(data.comp, zones[0], data)" />
            </div>
            <div class="screen-zone" :style="getZoneStyle(zones[1])" :data-navigate="zones[1]?.props?.navigateTo?.screenId || undefined" @click="handleZoneClick(zones[1])">
              <zone-components :zone="zones[1]" @component-click="(data) => handleComponentClick(data.comp, zones[1], data)" />
            </div>
          </div>
          <div class="screen-row">
            <div class="screen-zone" :style="getZoneStyle(zones[2])" :data-navigate="zones[2]?.props?.navigateTo?.screenId || undefined" @click="handleZoneClick(zones[2])">
              <zone-components :zone="zones[2]" @component-click="(data) => handleComponentClick(data.comp, zones[2], data)" />
            </div>
            <div class="screen-zone" :style="getZoneStyle(zones[3])" :data-navigate="zones[3]?.props?.navigateTo?.screenId || undefined" @click="handleZoneClick(zones[3])">
              <zone-components :zone="zones[3]" @component-click="(data) => handleComponentClick(data.comp, zones[3], data)" />
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, shallowRef, h, provide, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ChartLine from './presets/ChartLine.vue'
import ChartBar from './presets/ChartBar.vue'
import ChartPie from './presets/ChartPie.vue'
import DataTable from './presets/DataTable.vue'
import TextBlock from './presets/TextBlock.vue'
import ImageBlock from './presets/ImageBlock.vue'

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const screenList = ref([])
const currentScreen = ref(null)
const customComponentMap = shallowRef({})

// 预设组件映射
const presetComponentMap = {
  'chart-line': ChartLine,
  'chart-bar': ChartBar,
  'chart-pie': ChartPie,
  'table': DataTable,
  'text': TextBlock,
  'image': ImageBlock
}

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
  // 预设组件：从 presetComponentMap 获取
  if (normalized.isPreset && normalized.type && presetComponentMap[normalized.type]) {
    normalized.component = presetComponentMap[normalized.type]
  }
  // 自定义组件：从 customComponentMap 获取
  if (!normalized.isPreset && normalized.name && customComponentMap.value[normalized.name]) {
    normalized.component = customComponentMap.value[normalized.name]
  }
  // 确保 dataSource 默认值
  if (!normalized.dataSource) {
    normalized.dataSource = { type: 'mock' }
  } else {
    normalized.dataSource = { type: 'mock', ...normalized.dataSource }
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

// 处理区域/组件点击导航
const handleZoneClick = (zone, clickData) => {
  const navigateTo = zone.props?.navigateTo
  if (!navigateTo || !navigateTo.screenId) return
  doNavigate(navigateTo, clickData)
}

const handleComponentClick = (comp, zone, eventData) => {
  // 组件级 navigateTo 优先
  const navigateTo = comp.navigateTo?.screenId ? comp.navigateTo : zone.props?.navigateTo
  if (!navigateTo || !navigateTo.screenId) return
  // eventData = { comp, clickData }，只传 clickData 部分
  doNavigate(navigateTo, eventData?.clickData || null)
}

// 跳转到指定大屏的通用函数
const navigateToScreen = (screenIdOrName, params = {}) => {
  const screen = screenList.value.find(s => s.id === screenIdOrName || s.name === screenIdOrName)
  if (!screen) {
    console.warn(`未找到大屏: ${screenIdOrName}`)
    return
  }
  const query = { ...params, screenId: screen.id }
  router.push({ path: '/big-screen-display', query })
}

const doNavigate = (navigateTo, clickData) => {
  const query = {}
  // 只传递简单的键值对数据，过滤掉对象类型的值
  if (navigateTo.passClickData && clickData && typeof clickData === 'object') {
    Object.entries(clickData).forEach(([k, v]) => {
      if (v !== undefined && v !== null && typeof v !== 'object') {
        query[k] = String(v)
      }
    })
  }
  // 解析 paramsJson
  if (navigateTo.paramsJson) {
    try {
      const params = JSON.parse(navigateTo.paramsJson)
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') query[k] = String(v)
      })
    } catch (e) {
      console.warn('跳转参数JSON解析失败:', e)
    }
  }
  navigateToScreen(navigateTo.screenId, query)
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

    // 支持从URL参数指定screenId
    const urlScreenId = route.query.screenId
    const mainScreen = urlScreenId
      ? enabledScreens.find((s) => s.id === urlScreenId)
      : enabledScreens.find((s) => Boolean(s.isMainScreen))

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
  emits: ['component-click'],
  setup(props, { emit }) {
    return () => {
      const zone = props.zone
      if (!zone || !zone.components || zone.components.length === 0) return null
      return zone.components.map((comp, compIndex) => {
        const hasComponentNav = comp.navigateTo?.screenId
        const attrs = hasComponentNav
          ? {
              'data-navigate': comp.navigateTo.screenId,
              onClick: (e) => {
                e.stopPropagation() // 阻止冒泡到区域的点击
                emit('component-click', { comp, clickData: null })
              }
            }
          : {}
        return h('div', { class: 'screen-component', key: compIndex, ...attrs }, [
          comp.component
            ? h(comp.component, { title: comp.label, dataSource: comp.dataSource || { type: 'mock' }, data: comp.data || null })
            : h('div', { class: 'component-placeholder' }, [h('span', comp.label || '未加载组件')])
        ])
      })
    }
  }
}

// 向子组件提供跳转函数，组件可通过 inject('navigateToScreen') 调用
provide('navigateToScreen', navigateToScreen)
// 向子组件提供当前URL查询参数
provide('screenQuery', computed(() => ({ ...route.query })))

onMounted(() => {
  loadScreens()
})

// 监听URL参数变化，切换大屏（包括后退/前进）
watch(() => route.query.screenId, (newScreenId) => {
  if (newScreenId) {
    const screen = screenList.value.find(s => s.id === newScreenId)
    if (screen) {
      currentScreen.value = { ...screen, zones: normalizeZones(screen.zones) }
    }
  } else {
    // 没有指定screenId时，显示主屏或第一个
    const mainScreen = screenList.value.find(s => Boolean(s.isMainScreen)) || screenList.value[0]
    if (mainScreen) {
      currentScreen.value = { ...mainScreen, zones: normalizeZones(mainScreen.zones) }
    }
  }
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

  &[data-navigate] {
    cursor: pointer;
    &:hover {
      outline: 2px solid #409eff;
      outline-offset: -2px;
    }
  }
}

.screen-component {
  flex: 1;

  &[data-navigate] {
    cursor: pointer;
    &:hover {
      outline: 2px solid #67c23a;
      outline-offset: -2px;
    }
  }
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

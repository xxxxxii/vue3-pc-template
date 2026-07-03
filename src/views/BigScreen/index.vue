<template>
  <div class="big-screen-config">
    <!-- 顶部大屏选择和操作 -->
    <div class="screen-header">
      <div class="screen-selector">
        <span class="label">选择大屏：</span>
        <el-select v-model="currentScreenId" placeholder="请选择大屏" @change="handleScreenChange" style="width: 200px;">
          <el-option v-for="screen in screenList" :key="screen.id" :label="screen.name" :value="screen.id" />
        </el-select>
        <span class="label">版本：</span>
        <el-select v-model="currentVersion" placeholder="请选择版本" @change="handleVersionChange" style="width: 140px;">
          <el-option v-for="version in versionOptions" :key="version.value" :label="version.label" :value="version.value" />
        </el-select>
        <span class="label">启用：</span>
        <el-switch v-model="currentVersionEnabled" @change="handleVersionEnabledChange" />
        <span class="label">主屏：</span>
        <el-switch v-model="currentIsMainScreen" @change="handleMainScreenChange" />
        <el-button type="primary" @click="handleNewScreen">新建大屏</el-button>
        <el-button type="danger" @click="handleDeleteScreen" :disabled="!currentScreenId">删除</el-button>
      </div>
      <div class="header-right">
        <span class="title">大屏尺寸：</span>
        <el-input-number v-model="screenWidth" :min="800" :max="7680" :step="100" size="default" />
        <span class="size-separator">×</span>
        <el-input-number v-model="screenHeight" :min="600" :max="4320" :step="100" size="default" />
        <span class="size-unit">px</span>
        <el-tag :type="currentPublished ? 'success' : 'info'">{{ currentPublished ? '已发布' : '未发布' }}</el-tag>
        <el-button type="success" @click="handlePublish" :disabled="!currentScreenId">发布</el-button>
      </div>
    </div>

    <!-- 布局模板选择 -->
    <div class="template-header">
      <div class="header-left">
        <span class="title">选择布局模板：</span>
        <div class="template-options">
          <div
            v-for="template in layoutTemplates"
            :key="template.id"
            class="template-option"
            :class="{ active: currentTemplate === template.id }"
            @click="selectTemplate(template.id)"
          >
            <div class="template-preview" v-html="template.preview"></div>
            <span class="template-name">{{ template.name }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 主体内容区域 -->
    <div class="config-body">
      <!-- 左侧组件列表 -->
      <div class="component-panel">
        <div class="panel-title">预设组件</div>
        <div class="component-list">
          <div
            v-for="component in presetComponents"
            :key="component.type"
            class="component-item"
            draggable="true"
            @dragstart="handleDragStart($event, component)"
          >
            <el-icon :size="24">
              <component :is="component.icon" />
            </el-icon>
            <span>{{ component.label }}</span>
          </div>
        </div>

        <div class="panel-title" style="margin-top: 20px;">自定义组件</div>
        <div class="component-list">
          <div
            v-for="component in customComponents"
            :key="component.name"
            class="component-item"
            draggable="true"
            @dragstart="handleCustomDragStart($event, component)"
          >
            <el-icon :size="24"><Box /></el-icon>
            <span>{{ component.label }}</span>
          </div>
        </div>
      </div>

      <!-- 中间大屏布局区域 -->
      <div class="canvas-area">
        <div class="canvas-header">
          <el-button type="primary" @click="handleSave">保存配置</el-button>
          <el-button @click="handlePreview">预览</el-button>
          <el-button @click="handleClear">清空</el-button>
          <el-button type="warning" @click="goToDisplay">跳转展示页</el-button>
          <el-button type="success" @click="handleExport">导出JSON</el-button>
          <el-button type="info" @click="handleImport">导入JSON</el-button>
        </div>

        <!-- 布局画布 -->
        <div class="layout-canvas" :class="'layout-' + currentTemplate">
          <div
            v-for="(zone, index) in currentLayoutZones"
            :key="index"
            class="layout-zone"
            :class="{ 'has-component': zone.components && zone.components.length > 0 }"
            @dragover.prevent
            @drop="handleZoneDrop($event, index)"
            @click="selectZone(index)"
          >
            <!-- 放置的组件列表 -->
            <div v-if="zone.components && zone.components.length > 0" class="zone-components">
              <div
                v-for="(comp, compIndex) in zone.components"
                :key="compIndex"
                class="zone-component-item"
              >
                <!-- 预设组件显示 -->
                <template v-if="comp.isPreset">
                  <div class="component-content">
                    <el-icon :size="32"><component :is="comp.icon" /></el-icon>
                    <span>{{ comp.label }}</span>
                  </div>
                </template>
                <!-- 自定义组件动态渲染 -->
                <template v-else>
                  <component :is="comp.component" class="custom-component-wrapper" />
                </template>
                <div class="component-actions">
                  <el-button size="small" type="danger" circle @click.stop="removeZoneComponent(index, compIndex)">
                    <el-icon><Close /></el-icon>
                  </el-button>
                </div>
              </div>
            </div>
            <!-- 空状态 -->
            <div v-else class="zone-empty">
              <el-icon :size="24"><Plus /></el-icon>
              <span>拖拽组件到此处</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧属性配置 -->
      <div class="property-panel">
        <div class="panel-title">属性配置</div>

        <div v-if="selectedZoneData" class="property-form">
          <el-form label-width="80px" size="default">
            <el-form-item label="区域">
              <span>区域 {{ selectedZoneIndex + 1 }}</span>
            </el-form-item>

            <el-form-item v-if="selectedZoneData.components && selectedZoneData.components.length > 0" label="组件">
              <div class="zone-components-list">
                <div v-for="(comp, idx) in selectedZoneData.components" :key="idx" class="component-list-item">
                  <span>{{ comp.label }}</span>
                </div>
              </div>
            </el-form-item>

            <el-form-item v-if="selectedZoneData.components && selectedZoneData.components.length > 0" label="背景色">
              <el-color-picker v-model="selectedZoneData.props.background" />
            </el-form-item>
          </el-form>
        </div>

        <div v-else class="empty-property">
          <el-empty description="请选择布局区域进行配置" :image-size="80" />
        </div>
      </div>
    </div>

    <!-- 预览对话框 -->
    <el-dialog v-model="previewVisible" title="大屏预览" width="95%" top="2vh" destroy-on-close>
      <div class="preview-container">
        <div class="preview-layout" :class="'layout-' + currentTemplate">
          <div
            v-for="(zone, index) in currentLayoutZones"
            :key="index"
            class="preview-zone"
            :style="{ background: zone.props.background }"
          >
            <template v-if="zone.components && zone.components.length > 0">
              <div
                v-for="(comp, compIndex) in zone.components"
                :key="compIndex"
                class="preview-component"
              >
                <!-- 预设组件显示 -->
                <template v-if="comp.isPreset">
                  <div class="mock-chart">
                    <el-icon :size="40"><component :is="comp.icon" /></el-icon>
                    <span>{{ comp.label }}</span>
                  </div>
                </template>
                <!-- 自定义组件动态渲染 -->
                <template v-else>
                  <component :is="comp.component" />
                </template>
              </div>
            </template>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, shallowRef, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Close, Plus, Box } from '@element-plus/icons-vue'

const router = useRouter()

// 存储已加载的自定义组件映射
const customComponentMap = shallowRef({})

// 动态导入自定义组件
const customComponents = shallowRef([
  { name: 'test', label: 'Test组件', path: './test.vue' }
])

// 加载自定义组件
const loadCustomComponents = async () => {
  const componentMap = {}
  const loadedComponents = []

  try {
    const module = await import('./test.vue')
    componentMap['test'] = module.default
    loadedComponents.push({
      name: 'test',
      label: 'Test组件',
      isPreset: false
    })
  } catch (e) {
    console.error('加载自定义组件失败:', e)
  }

  customComponentMap.value = componentMap
  customComponents.value = loadedComponents
}
loadCustomComponents()

// 大屏列表管理
const screenList = ref([])
const currentScreenId = ref(null)

const createDefaultZones = (count = 2) => Array.from({ length: count }, () => ({
  components: [],
  props: { title: '', background: '#1a1a2e', dataSource: 'mock' }
}))

const normalizeComponent = (component) => {
  if (!component || typeof component !== 'object') return component

  const normalized = { ...component }
  if (!normalized.isPreset && normalized.name && customComponentMap.value[normalized.name]) {
    normalized.component = customComponentMap.value[normalized.name]
  }
  return normalized
}

const normalizeZones = (zones = []) => {
  if (!Array.isArray(zones)) return createDefaultZones(2)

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

const serializeZones = (zones = []) => {
  if (!Array.isArray(zones)) return []

  return zones.map((zone) => ({
    ...zone,
    components: Array.isArray(zone.components)
      ? zone.components.map((component) => {
          const serialized = { ...component }
          delete serialized.component
          return serialized
        })
      : [],
    props: {
      ...(zone.props || {})
    }
  }))
}

// 加载大屏列表
const loadScreenList = async () => {
  try {
    const response = await fetch('/screens.json')
    if (response.ok) {
      const data = await response.json()
      screenList.value = Array.isArray(data) ? data.map((screen) => ({
        ...screen,
        zones: normalizeZones(screen.zones)
      })) : []
    }
  } catch (e) {
    // 如果没有后端，先用本地存储
    const saved = localStorage.getItem('bigScreenList')
    if (saved) {
      const data = JSON.parse(saved)
      screenList.value = Array.isArray(data) ? data.map((screen) => ({
        ...screen,
        zones: normalizeZones(screen.zones)
      })) : []
    } else {
      screenList.value = []
    }
  }
}

// 保存大屏列表
const saveScreenList = async () => {
  const payload = JSON.stringify(screenList.value, null, 2)
  localStorage.setItem('bigScreenList', payload)

  try {
    const response = await fetch('/api/screens', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: payload
    })

    if (!response.ok) {
      throw new Error('write failed')
    }

    return true
  } catch (error) {
    console.error('写入 screens.json 失败:', error)
    return false
  }
}

// 导出配置到文件
const handleExport = () => {
  const dataStr = JSON.stringify(screenList.value, null, 2)
  const blob = new Blob([dataStr], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'screens.json'
  link.click()
  URL.revokeObjectURL(url)
  ElMessage.success('配置已导出，请下载 screens.json 文件')
}

// 导入配置
const handleImport = () => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json'
  input.onchange = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result)
          if (Array.isArray(data)) {
            screenList.value = data
            localStorage.setItem('bigScreenList', JSON.stringify(data))
            ElMessage.success('配置导入成功')
          } else {
            ElMessage.error('文件格式不正确')
          }
        } catch (err) {
          ElMessage.error('解析文件失败')
        }
      }
      reader.readAsText(file)
    }
  }
  input.click()
}

// 新建大屏
const handleNewScreen = async () => {
  try {
    const { value: name } = await ElMessageBox.prompt('请输入大屏名称', '新建大屏', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPlaceholder: '大屏名称',
      inputValidator: (value) => {
        if (!value) return '请输入大屏名称'
        if (screenList.value.some(s => s.name === value)) return '大屏名称已存在'
        return true
      }
    })

    const newScreen = {
      id: Date.now().toString(),
      name: name,
      version: currentVersion.value || 'v1.0',
      published: false,
      enabled: true,
      isMainScreen: false,
      template: 'two-column',
      screenWidth: 1920,
      screenHeight: 1080,
      zones: [
        { components: [], props: { title: '', background: '#1a1a2e', dataSource: 'mock' } },
        { components: [], props: { title: '', background: '#1a1a2e', dataSource: 'mock' } },
      ]
    }

    screenList.value.push(newScreen)
    await saveScreenList()
    currentScreenId.value = newScreen.id
    loadScreenConfig(newScreen)
    ElMessage.success('新建成功')
  } catch (e) {
    // 用户取消
  }
}

// 删除大屏
const handleDeleteScreen = async () => {
  if (!currentScreenId.value) return

  try {
    await ElMessageBox.confirm('确定要删除该大屏吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const index = screenList.value.findIndex(s => s.id === currentScreenId.value)
    if (index > -1) {
      screenList.value.splice(index, 1)
      await saveScreenList()
      currentScreenId.value = screenList.value.length > 0 ? screenList.value[0].id : null
      if (currentScreenId.value) {
        loadScreenConfig(screenList.value[0])
      } else {
        resetConfig()
      }
      ElMessage.success('删除成功')
    }
  } catch (e) {
    // 用户取消
  }
}

// 切换大屏
const handleScreenChange = (screenId) => {
  const screen = screenList.value.find(s => s.id === screenId)
  if (screen) {
    loadScreenConfig(screen)
  }
}

// 加载大屏配置
const loadScreenConfig = (screen) => {
  if (!screen) return

  currentScreenName.value = screen.name || ''
  currentTemplate.value = screen.template || 'two-column'
  screenWidth.value = screen.screenWidth || 1920
  screenHeight.value = screen.screenHeight || 1080
  currentVersion.value = screen.version || 'v1.0'
  currentPublished.value = Boolean(screen.published)
  currentVersionEnabled.value = screen.enabled !== false
  currentIsMainScreen.value = Boolean(screen.isMainScreen)
  currentLayoutZones.value = normalizeZones(screen.zones)
}

// 重置配置
const resetConfig = () => {
  currentScreenName.value = ''
  currentTemplate.value = 'two-column'
  screenWidth.value = 1920
  screenHeight.value = 1080
  currentLayoutZones.value = createDefaultZones(2)
}

onMounted(() => {
  loadScreenList()
})

// 预设组件列表
const presetComponents = [
  { type: 'chart-line', label: '折线图', icon: 'DataLine', isPreset: true, defaultProps: { title: '折线图', background: '#1a1a2e', dataSource: 'mock' } },
  { type: 'chart-bar', label: '柱状图', icon: 'Histogram', isPreset: true, defaultProps: { title: '柱状图', background: '#1a1a2e', dataSource: 'mock' } },
  { type: 'chart-pie', label: '饼图', icon: 'PieChart', isPreset: true, defaultProps: { title: '饼图', background: '#1a1a2e', dataSource: 'mock' } },
  { type: 'table', label: '数据表格', icon: 'Grid', isPreset: true, defaultProps: { title: '数据表格', background: '#1a1a2e', dataSource: 'mock' } },
  { type: 'text', label: '文本', icon: 'Document', isPreset: true, defaultProps: { title: '文本', background: '#1a1a2e' } },
  { type: 'image', label: '图片', icon: 'Picture', isPreset: true, defaultProps: { title: '图片', background: '#1a1a2e' } },
]

// 布局模板配置
const layoutTemplates = [
  {
    id: 'two-column',
    name: '双列布局',
    zones: 2,
    preview: '<div style="display:flex;height:100%;gap:10px"><div style="flex:1;background:#409eff;border-radius:4px;"></div><div style="flex:1;background:#67c23a;border-radius:4px;"></div></div>'
  },
  {
    id: 'three-column',
    name: '三列布局',
    zones: 3,
    preview: '<div style="display:flex;height:100%;gap:10px"><div style="flex:1;background:#409eff;border-radius:4px;"></div><div style="flex:1;background:#e6a23c;border-radius:4px;"></div><div style="flex:1;background:#67c23a;border-radius:4px;"></div></div>'
  },
  {
    id: 'left-main',
    name: '左主右副',
    zones: 3,
    preview: '<div style="display:flex;height:100%;gap:10px"><div style="flex:1;background:#409eff;border-radius:4px;"></div><div style="flex:2;display:flex;flex-direction:column;gap:10px"><div style="flex:1;background:#e6a23c;border-radius:4px;"></div><div style="flex:1;background:#67c23a;border-radius:4px;"></div></div></div>'
  },
  {
    id: 'dashboard',
    name: '仪表盘',
    zones: 4,
    preview: '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;grid-template-rows:1fr 1fr;height:100%;gap:10px"><div style="background:#409eff;border-radius:4px;"></div><div style="background:#e6a23c;border-radius:4px;"></div><div style="background:#67c23a;border-radius:4px;"></div><div style="grid-column:span 2;background:#f56c6c;border-radius:4px;"></div></div>'
  },
  {
    id: 'four-grid',
    name: '四宫格',
    zones: 4,
    preview: '<div style="display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;height:100%;gap:10px"><div style="background:#409eff;border-radius:4px;"></div><div style="background:#67c23a;border-radius:4px;"></div><div style="background:#e6a23c;border-radius:4px;"></div><div style="background:#f56c6c;border-radius:4px;"></div></div>'
  },
]

// 当前状态
const currentScreenName = ref('')
const currentTemplate = ref('two-column')
const screenWidth = ref(1920)
const screenHeight = ref(1080)
const currentVersion = ref('v1.0')
const currentPublished = ref(false)
const currentVersionEnabled = ref(true)
const currentIsMainScreen = ref(false)
const versionOptions = [
  { label: 'v1.0', value: 'v1.0' },
  { label: 'v1.1', value: 'v1.1' },
  { label: 'v2.0', value: 'v2.0' }
]
const currentLayoutZones = ref([
  { components: [], props: { title: '', background: '#1a1a2e', dataSource: 'mock' } },
  { components: [], props: { title: '', background: '#1a1a2e', dataSource: 'mock' } },
])
const selectedZoneIndex = ref(null)
const previewVisible = ref(false)

// 选中的区域数据
const selectedZoneData = computed(() => {
  if (selectedZoneIndex.value === null) return null
  return currentLayoutZones.value[selectedZoneIndex.value]
})

// 版本变更
const handleVersionChange = async (version) => {
  if (!currentScreenId.value) return

  const screenIndex = screenList.value.findIndex(s => s.id === currentScreenId.value)
  if (screenIndex > -1) {
    screenList.value[screenIndex].version = version
    await saveScreenList()
    ElMessage.success('版本已更新')
  }
}

// 启用/禁用当前版本
const handleVersionEnabledChange = async (enabled) => {
  if (!currentScreenId.value) return

  const screenIndex = screenList.value.findIndex(s => s.id === currentScreenId.value)
  if (screenIndex > -1) {
    screenList.value[screenIndex].enabled = enabled
    await saveScreenList()
    ElMessage.success(enabled ? '当前版本已启用' : '当前版本已停用')
  }
}

// 设置主屏
const handleMainScreenChange = async (isMainScreen) => {
  if (!currentScreenId.value) return

  const screenIndex = screenList.value.findIndex(s => s.id === currentScreenId.value)
  if (screenIndex > -1) {
    screenList.value.forEach((screen) => {
      screen.isMainScreen = false
    })
    screenList.value[screenIndex].isMainScreen = isMainScreen
    await saveScreenList()
    ElMessage.success(isMainScreen ? '已设置为主屏' : '已取消主屏')
  }
}

// 发布配置
const handlePublish = async () => {
  if (!currentScreenId.value) return

  const screenIndex = screenList.value.findIndex(s => s.id === currentScreenId.value)
  if (screenIndex > -1) {
    screenList.value[screenIndex].template = currentTemplate.value
    screenList.value[screenIndex].screenWidth = screenWidth.value
    screenList.value[screenIndex].screenHeight = screenHeight.value
    screenList.value[screenIndex].version = currentVersion.value || 'v1.0'
    screenList.value[screenIndex].enabled = currentVersionEnabled.value
    screenList.value[screenIndex].isMainScreen = currentIsMainScreen.value
    screenList.value[screenIndex].zones = serializeZones(currentLayoutZones.value)
    screenList.value[screenIndex].published = true
    screenList.value[screenIndex].publishedAt = new Date().toISOString()

    const saved = await saveScreenList()
    currentPublished.value = true
    if (saved) {
      ElMessage.success('大屏配置已发布')
    } else {
      ElMessage.warning('配置已更新，但发布状态未能写入文件')
    }
  }
}

// 选择模板
const selectTemplate = (templateId) => {
  const template = layoutTemplates.find(t => t.id === templateId)
  if (!template) return

  currentTemplate.value = templateId
  // 重新初始化布局区域（支持多个组件）
  currentLayoutZones.value = createDefaultZones(template.zones)
  selectedZoneIndex.value = null
}

// 拖拽预设组件开始
const handleDragStart = (event, component) => {
  event.dataTransfer.setData('component', JSON.stringify(component))
}

// 拖拽自定义组件开始
const handleCustomDragStart = (event, component) => {
  event.dataTransfer.setData('component', JSON.stringify({
    ...component,
    isPreset: false
  }))
}

// 区域放置组件
const handleZoneDrop = (event, index) => {
  event.preventDefault()
  const componentData = event.dataTransfer.getData('component')
  if (!componentData) return

  const component = JSON.parse(componentData)

  // 如果是非预设组件，从映射中获取实际的组件
  if (!component.isPreset && component.name && customComponentMap.value[component.name]) {
    component.component = customComponentMap.value[component.name]
  }

  // 将组件添加到区域（支持多个组件）
  if (!currentLayoutZones.value[index].components) {
    currentLayoutZones.value[index].components = []
  }
  currentLayoutZones.value[index].components.push(component)
  selectedZoneIndex.value = index
}

// 选择区域
const selectZone = (index) => {
  selectedZoneIndex.value = index
}

// 移除区域中的指定组件
const removeZoneComponent = (zoneIndex, compIndex) => {
  currentLayoutZones.value[zoneIndex].components.splice(compIndex, 1)
  if (selectedZoneIndex.value === zoneIndex && currentLayoutZones.value[zoneIndex].components.length === 0) {
    selectedZoneIndex.value = null
  }
}

// 保存配置
const handleSave = async () => {
  if (!currentScreenId.value) {
    ElMessage.warning('请先选择一个大屏')
    return
  }

  const screenIndex = screenList.value.findIndex(s => s.id === currentScreenId.value)
  if (screenIndex > -1) {
    screenList.value[screenIndex].template = currentTemplate.value
    screenList.value[screenIndex].screenWidth = screenWidth.value
    screenList.value[screenIndex].screenHeight = screenHeight.value
    screenList.value[screenIndex].version = currentVersion.value || 'v1.0'
    screenList.value[screenIndex].zones = serializeZones(currentLayoutZones.value)

    const saved = await saveScreenList()
    if (saved) {
      ElMessage.success('配置保存成功，并已写入 screens.json')
    } else {
      ElMessage.warning('配置已保存到本地缓存，但未能写入 screens.json')
    }
  }
}

const goToDisplay = () => {
  router.push('/big-screen-display')
}

// 预览
const handlePreview = () => {
  const hasComponent = currentLayoutZones.value.some(z => z.components && z.components.length > 0)
  if (!hasComponent) {
    ElMessage.warning('请先添加组件')
    return
  }
  previewVisible.value = true
}

// 清空
const handleClear = () => {
  const template = layoutTemplates.find(t => t.id === currentTemplate.value)
  currentLayoutZones.value = Array.from({ length: template.zones }, () => ({
    components: [],
    props: { title: '', background: '#1a1a2e', dataSource: 'mock' }
  }))
  selectedZoneIndex.value = null
  ElMessage.info('已清空')
}
</script>

<style scoped lang="scss">
.big-screen-config {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 84px);
  background: #0a0a0a;
  padding: 16px;
}

.screen-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: #1a1a2e;
  border-radius: 8px;
  margin-bottom: 16px;

  .screen-selector {
    display: flex;
    align-items: center;
    gap: 12px;

    .label {
      color: #fff;
      font-size: 16px;
    }
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .title {
    color: #fff;
    font-size: 16px;
    margin-right: 10px;
  }

  .size-separator {
    color: #fff;
    font-size: 16px;
  }

  .size-unit {
    color: #999;
    font-size: 14px;
  }
}

.template-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: #1a1a2e;
  border-radius: 8px;
  margin-bottom: 16px;

  .header-left {
    display: flex;
    align-items: center;
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .title {
    color: #fff;
    font-size: 16px;
    margin-right: 20px;
  }

  .template-options {
    display: flex;
    gap: 16px;
  }

  .template-option {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 10px;
    background: #16213e;
    border-radius: 8px;
    cursor: pointer;
    border: 2px solid transparent;
    transition: all 0.3s;

    &:hover, &.active {
      border-color: #409eff;
      background: #0f3460;
    }

    .template-preview {
      width: 100px;
      height: 50px;
      margin-bottom: 8px;
    }

    .template-name {
      color: #fff;
      font-size: 12px;
    }
  }

  .size-separator {
    color: #fff;
    font-size: 16px;
  }

  .size-unit {
    color: #999;
    font-size: 14px;
  }
}

.config-body {
  display: flex;
  flex: 1;
  gap: 16px;
  min-height: 0;
}

.component-panel {
  width: 200px;
  background: #1a1a2e;
  border-radius: 8px;
  padding: 16px;
  overflow-y: auto;

  .panel-title {
    color: #fff;
    font-size: 16px;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid #333;
  }

  .component-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .component-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px;
    background: #16213e;
    border-radius: 8px;
    cursor: grab;
    color: #fff;
    transition: all 0.3s;

    &:hover {
      background: #0f3460;
      transform: translateX(4px);
    }

    span {
      font-size: 14px;
    }
  }
}

.canvas-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;

  .canvas-header {
    display: flex;
    gap: 12px;
    margin-bottom: 16px;
  }

  .layout-canvas {
    flex: 1;
    background: #0f0f23;
    border-radius: 8px;
    padding: 20px;
    overflow: auto;

    // 双列布局
    &.layout-two-column {
      display: flex;
      gap: 20px;

      .layout-zone {
        flex: 1;
        min-height: 400px;
      }
    }

    // 三列布局
    &.layout-three-column {
      display: flex;
      gap: 20px;

      .layout-zone {
        flex: 1;
        min-height: 400px;
      }
    }

    // 左主右副
    &.layout-left-main {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
      grid-template-rows: repeat(2, minmax(0, 1fr));
      gap: 20px;

      .layout-zone:nth-child(1) {
        grid-row: span 2;
        min-height: 100%;
      }

      .layout-zone:nth-child(2),
      .layout-zone:nth-child(3) {
        min-height: 0;
      }
    }

    // 仪表盘布局
    &.layout-dashboard {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      grid-template-rows: 1fr 1fr;
      gap: 20px;

      .layout-zone:nth-child(4) {
        grid-column: span 2;
      }
    }

    // 四宫格布局
    &.layout-four-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: 1fr 1fr;
      gap: 20px;
    }
  }

  .layout-zone {
    background: #1a1a2e;
    border: 2px dashed #333;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 200px;
    padding: 16px;

    &:hover {
      border-color: #409eff;
    }

    &.has-component {
      border-style: solid;
      border-color: #67c23a;
      justify-content: flex-start;
      align-items: stretch;
    }

    .zone-components {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 10px;

      .zone-component-item {
        background: #16213e;
        border-radius: 6px;
        padding: 12px;
        position: relative;
        min-height: 80px;
        display: flex;
        align-items: center;
        justify-content: center;

        .component-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          color: #409eff;

          span {
            font-size: 14px;
          }
        }

        .custom-component-wrapper {
          width: 100%;
          height: 100%;
        }

        .component-actions {
          position: absolute;
          top: 8px;
          right: 8px;
        }

        .component-info {
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: #fff;
          font-size: 14px;
        }
      }
    }

    .zone-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      color: #666;

      span {
        font-size: 14px;
      }
    }
  }
}

.property-panel {
  width: 280px;
  background: #1a1a2e;
  border-radius: 8px;
  padding: 16px;
  overflow-y: auto;

  .panel-title {
    color: #fff;
    font-size: 16px;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid #333;
  }

  .property-form {
    .el-form-item {
      margin-bottom: 18px;
    }

    .el-divider {
      border-color: #333;
    }
  }

  .zone-components-list {
    .component-list-item {
      padding: 8px 12px;
      background: #16213e;
      border-radius: 4px;
      margin-bottom: 8px;
      color: #fff;
      font-size: 14px;
    }
  }

  .empty-property {
    padding: 40px 0;
  }
}

.preview-container {
  background: #0a0a0a;
  padding: 20px;
  border-radius: 8px;

  .preview-layout {
    width: 100%;
    height: 600px;
    display: flex;
    gap: 20px;

    &.layout-two-column {
      .preview-zone {
        flex: 1;
      }
    }

    &.layout-three-column {
      .preview-zone {
        flex: 1;
      }
    }

    &.layout-left-main {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
      grid-template-rows: repeat(2, minmax(0, 1fr));
      gap: 20px;

      .preview-zone:nth-child(1) {
        grid-row: span 2;
        min-height: 100%;
      }

      .preview-zone:nth-child(2),
      .preview-zone:nth-child(3) {
        min-height: 0;
      }
    }

    &.layout-dashboard {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      grid-template-rows: 1fr 1fr;

      .preview-zone:nth-child(4) {
        grid-column: span 2;
      }
    }

    &.layout-four-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: 1fr 1fr;
    }
  }

  .preview-zone {
    background: #1a1a2e;
    border-radius: 8px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;

    .preview-component {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #16213e;
      border-radius: 8px;
      position: relative;

      .mock-chart {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        color: #409eff;

        span {
          font-size: 18px;
        }
      }
    }
  }
}
</style>

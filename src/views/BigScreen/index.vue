<template>
  <div class="big-screen-config">
    <!-- 顶部大屏选择和操作 -->
    <div class="screen-header">
      <div class="screen-selector">
        <span class="label">选择大屏：</span>
        <el-select v-model="currentScreenId" placeholder="请选择大屏" @change="handleScreenChange" style="width: 200px;">
          <el-option v-for="screen in screenList" :key="screen.id" :label="screen.name" :value="screen.id"></el-option>
        </el-select>
        <span class="label">版本：</span>
        <el-select v-model="currentVersion" placeholder="请选择版本" @change="handleVersionChange" style="width: 140px;">
          <el-option v-for="version in versionOptions" :key="version.value" :label="version.label" :value="version.value"></el-option>
        </el-select>
        <span class="label">启用：</span>
        <el-switch v-model="currentVersionEnabled" @change="handleVersionEnabledChange"></el-switch>
        <span class="label">主屏：</span>
        <el-switch v-model="currentIsMainScreen" @change="handleMainScreenChange"></el-switch>
        <el-button type="primary" @click="handleNewScreen">新建大屏</el-button>
        <el-button type="danger" @click="handleDeleteScreen" :disabled="!currentScreenId">删除</el-button>
      </div>
      <div class="header-right">
        <span class="title">大屏尺寸：</span>
        <el-input-number v-model="screenWidth" :min="800" :max="7680" :step="100" size="default"></el-input-number>
        <span class="size-separator">×</span>
        <el-input-number v-model="screenHeight" :min="600" :max="4320" :step="100" size="default"></el-input-number>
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
              <component :is="component.icon"></component>
            </el-icon>
            <span>{{ component.label }}</span>
          </div>
        </div>

        <div class="panel-title" style="margin-top: 20px;">自定义组件</div>
        <el-input v-model="customSearchKey" placeholder="搜索组件" clearable size="default" style="margin-bottom: 10px;"></el-input>
        <div class="component-list">
          <div
            v-for="component in filteredCustomComponents"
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
            class="layout-header"
            :class="{ 'has-component': headerZone.component, 'selected-zone': selectedZoneType === 'header', 'no-padding': headerZone.config.noPadding }"
            :style="headerLayoutStyle"
            @dragover.prevent
            @drop="handleHeaderDrop"
            @click="selectHeaderZone"
          >
            <template v-if="headerZone.component">
              <div class="header-component-item">
                <template v-if="headerZone.component.isPreset && headerZone.component.component">
                  <component :is="headerZone.component.component" :title="headerZone.component.label" :dataSource="headerZone.component.dataSource" class="custom-component-wrapper"></component>
                </template>
                <template v-else-if="headerZone.component.isPreset">
                  <div class="component-content">
                    <el-icon :size="24"><component :is="headerZone.component.icon"></component></el-icon>
                    <span>{{ headerZone.component.label }}</span>
                  </div>
                </template>
                <template v-else>
                  <component :is="headerZone.component.component" class="custom-component-wrapper"></component>
                </template>
                <div class="component-actions">
                  <el-button size="small" type="danger" circle @click.stop="removeHeaderComponent">
                    <el-icon><Close /></el-icon>
                  </el-button>
                </div>
              </div>
            </template>
            <div v-else class="zone-empty">
              <el-icon :size="20"><Plus /></el-icon>
              <span>拖拽组件到头部</span>
            </div>
          </div>
          <div class="layout-body">
            <!-- two-column / three-column: 所有区域在一排 -->
            <template v-if="currentTemplate === 'two-column' || currentTemplate === 'three-column'">
              <div
                v-for="(zone, index) in currentLayoutZones"
                :key="index"
                class="layout-zone"
                :class="{ 'has-component': zone.components && zone.components.length > 0 }"
                :style="getZoneStyle(zone)"
                @dragover.prevent
                @drop="handleZoneDrop($event, index)"
                @click="selectZone(index)"
              >
                <div v-if="zone.components && zone.components.length > 0" class="zone-components">
                  <div
                    v-for="(comp, compIndex) in zone.components"
                    :key="compIndex"
                    class="zone-component-item"
                  >
                    <template v-if="comp.isPreset && comp.component">
                      <component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource" class="custom-component-wrapper"></component>
                    </template>
                    <template v-else-if="comp.isPreset">
                      <div class="component-content">
                        <el-icon :size="32"><component :is="comp.icon"></component></el-icon>
                        <span>{{ comp.label }}</span>
                      </div>
                    </template>
                    <template v-else>
                      <component :is="comp.component" class="custom-component-wrapper"></component>
                    </template>
                    <div class="component-actions">
                      <el-button size="small" type="danger" circle @click.stop="removeZoneComponent(index, compIndex)">
                        <el-icon><Close /></el-icon>
                      </el-button>
                    </div>
                  </div>
                </div>
                <div v-else class="zone-empty">
                  <el-icon :size="24"><Plus /></el-icon>
                  <span>拖拽组件到此处</span>
                </div>
              </div>
            </template>

            <!-- left-main: 左侧区域跨两行，右侧两个区域垂直排列 -->
            <template v-else-if="currentTemplate === 'left-main'">
              <div
                class="layout-zone"
                :class="{ 'has-component': currentLayoutZones[0]?.components?.length > 0 }"
                :style="getZoneStyle(currentLayoutZones[0], 1)"
                @dragover.prevent
                @drop="handleZoneDrop($event, 0)"
                @click="selectZone(0)"
              >
                <div v-if="currentLayoutZones[0]?.components?.length > 0" class="zone-components">
                  <div v-for="(comp, compIndex) in currentLayoutZones[0].components" :key="compIndex" class="zone-component-item">
                    <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource" class="custom-component-wrapper"></component></template>
                    <template v-else-if="comp.isPreset"><div class="component-content"><el-icon :size="32"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                    <template v-else><component :is="comp.component" class="custom-component-wrapper"></component></template>
                    <div class="component-actions"><el-button size="small" type="danger" circle @click.stop="removeZoneComponent(0, compIndex)"><el-icon><Close /></el-icon></el-button></div>
                  </div>
                </div>
                <div v-else class="zone-empty"><el-icon :size="24"><Plus /></el-icon><span>拖拽组件到此处</span></div>
              </div>
              <div class="layout-column">
                <div v-for="zoneIdx in [1, 2]" :key="zoneIdx" class="layout-zone" :class="{ 'has-component': currentLayoutZones[zoneIdx]?.components?.length > 0 }" :style="getZoneStyle(currentLayoutZones[zoneIdx], 2)" @dragover.prevent @drop="handleZoneDrop($event, zoneIdx)" @click="selectZone(zoneIdx)">
                  <div v-if="currentLayoutZones[zoneIdx]?.components?.length > 0" class="zone-components">
                    <div v-for="(comp, compIndex) in currentLayoutZones[zoneIdx].components" :key="compIndex" class="zone-component-item">
                      <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource" class="custom-component-wrapper"></component></template>
                      <template v-else-if="comp.isPreset"><div class="component-content"><el-icon :size="32"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                      <template v-else><component :is="comp.component" class="custom-component-wrapper"></component></template>
                      <div class="component-actions"><el-button size="small" type="danger" circle @click.stop="removeZoneComponent(zoneIdx, compIndex)"><el-icon><Close /></el-icon></el-button></div>
                    </div>
                  </div>
                  <div v-else class="zone-empty"><el-icon :size="24"><Plus /></el-icon><span>拖拽组件到此处</span></div>
                </div>
              </div>
            </template>

            <!-- dashboard: 第一排3个，第二排1个跨2列 -->
            <template v-else-if="currentTemplate === 'dashboard'">
              <div class="layout-row">
                <div v-for="zoneIdx in [0, 1, 2]" :key="zoneIdx" class="layout-zone" :class="{ 'has-component': currentLayoutZones[zoneIdx]?.components?.length > 0 }" :style="getZoneStyle(currentLayoutZones[zoneIdx])" @dragover.prevent @drop="handleZoneDrop($event, zoneIdx)" @click="selectZone(zoneIdx)">
                  <div v-if="currentLayoutZones[zoneIdx]?.components?.length > 0" class="zone-components">
                    <div v-for="(comp, compIndex) in currentLayoutZones[zoneIdx].components" :key="compIndex" class="zone-component-item">
                      <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource" class="custom-component-wrapper"></component></template>
                      <template v-else-if="comp.isPreset"><div class="component-content"><el-icon :size="32"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                      <template v-else><component :is="comp.component" class="custom-component-wrapper"></component></template>
                      <div class="component-actions"><el-button size="small" type="danger" circle @click.stop="removeZoneComponent(zoneIdx, compIndex)"><el-icon><Close /></el-icon></el-button></div>
                    </div>
                  </div>
                  <div v-else class="zone-empty"><el-icon :size="24"><Plus /></el-icon><span>拖拽组件到此处</span></div>
                </div>
              </div>
              <div class="layout-row">
                <div class="layout-zone" :class="{ 'has-component': currentLayoutZones[3]?.components?.length > 0 }" :style="getZoneStyle(currentLayoutZones[3])" @dragover.prevent @drop="handleZoneDrop($event, 3)" @click="selectZone(3)">
                  <div v-if="currentLayoutZones[3]?.components?.length > 0" class="zone-components">
                    <div v-for="(comp, compIndex) in currentLayoutZones[3].components" :key="compIndex" class="zone-component-item">
                      <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource" class="custom-component-wrapper"></component></template>
                      <template v-else-if="comp.isPreset"><div class="component-content"><el-icon :size="32"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                      <template v-else><component :is="comp.component" class="custom-component-wrapper"></component></template>
                      <div class="component-actions"><el-button size="small" type="danger" circle @click.stop="removeZoneComponent(3, compIndex)"><el-icon><Close /></el-icon></el-button></div>
                    </div>
                  </div>
                  <div v-else class="zone-empty"><el-icon :size="24"><Plus /></el-icon><span>拖拽组件到此处</span></div>
                </div>
              </div>
            </template>

            <!-- four-grid: 两排，每排2个 -->
            <template v-else-if="currentTemplate === 'four-grid'">
              <div class="layout-row">
                <div v-for="zoneIdx in [0, 1]" :key="zoneIdx" class="layout-zone" :class="{ 'has-component': currentLayoutZones[zoneIdx]?.components?.length > 0 }" :style="getZoneStyle(currentLayoutZones[zoneIdx])" @dragover.prevent @drop="handleZoneDrop($event, zoneIdx)" @click="selectZone(zoneIdx)">
                  <div v-if="currentLayoutZones[zoneIdx]?.components?.length > 0" class="zone-components">
                    <div v-for="(comp, compIndex) in currentLayoutZones[zoneIdx].components" :key="compIndex" class="zone-component-item">
                      <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource" class="custom-component-wrapper"></component></template>
                      <template v-else-if="comp.isPreset"><div class="component-content"><el-icon :size="32"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                      <template v-else><component :is="comp.component" class="custom-component-wrapper"></component></template>
                      <div class="component-actions"><el-button size="small" type="danger" circle @click.stop="removeZoneComponent(zoneIdx, compIndex)"><el-icon><Close /></el-icon></el-button></div>
                    </div>
                  </div>
                  <div v-else class="zone-empty"><el-icon :size="24"><Plus /></el-icon><span>拖拽组件到此处</span></div>
                </div>
              </div>
              <div class="layout-row">
                <div v-for="zoneIdx in [2, 3]" :key="zoneIdx" class="layout-zone" :class="{ 'has-component': currentLayoutZones[zoneIdx]?.components?.length > 0 }" :style="getZoneStyle(currentLayoutZones[zoneIdx])" @dragover.prevent @drop="handleZoneDrop($event, zoneIdx)" @click="selectZone(zoneIdx)">
                  <div v-if="currentLayoutZones[zoneIdx]?.components?.length > 0" class="zone-components">
                    <div v-for="(comp, compIndex) in currentLayoutZones[zoneIdx].components" :key="compIndex" class="zone-component-item">
                      <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource" class="custom-component-wrapper"></component></template>
                      <template v-else-if="comp.isPreset"><div class="component-content"><el-icon :size="32"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                      <template v-else><component :is="comp.component" class="custom-component-wrapper"></component></template>
                      <div class="component-actions"><el-button size="small" type="danger" circle @click.stop="removeZoneComponent(zoneIdx, compIndex)"><el-icon><Close /></el-icon></el-button></div>
                    </div>
                  </div>
                  <div v-else class="zone-empty"><el-icon :size="24"><Plus /></el-icon><span>拖拽组件到此处</span></div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- 右侧属性配置 -->
      <div class="property-panel">
        <div class="panel-title">属性配置</div>

        <div v-if="selectedZoneType === 'header'" class="property-form">
          <el-form label-width="80px" size="default">
            <el-form-item label="区域">
              <span>头部区域</span>
            </el-form-item>

            <el-form-item label="无边距">
              <el-switch v-model="headerZone.config.noPadding" active-text="是" inactive-text="否"></el-switch>
            </el-form-item>

            <el-form-item label="高度">
              <el-select v-model="headerZone.config.heightMode" style="width: 110px; margin-right: 8px;">
                <el-option label="自适应" value="auto"></el-option>
                <el-option label="固定高度" value="fixed"></el-option>
              </el-select>
              <el-input-number
                v-if="headerZone.config.heightMode === 'fixed'"
                v-model="headerZone.config.height"
                :min="40"
                :max="600"
                :step="10"
                size="default"
              ></el-input-number>
              <span v-if="headerZone.config.heightMode === 'fixed'" class="size-unit">px</span>
            </el-form-item>

            <el-form-item v-if="headerZone.component" label="组件">
              <div class="zone-components-list">
                <div class="component-list-item">
                  <span>{{ headerZone.component.label }}</span>
                </div>
              </div>
            </el-form-item>
          </el-form>
        </div>

        <div v-else-if="selectedZoneType === 'body' && selectedZoneData" class="property-form">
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

            <el-form-item label="背景色">
              <el-color-picker v-model="selectedZoneData.props.background"></el-color-picker>
            </el-form-item>

            <!-- 跳转配置区域 -->
            <div class="navigate-config-section">
              <div class="navigate-config-header">
                <el-icon :size="16" color="#409eff"><Right /></el-icon>
                <span>跳转配置</span>
              </div>
              <div class="navigate-config-body">
                <el-form-item label="目标大屏">
                  <el-select v-model="selectedZoneData.props.navigateTo.screenId" placeholder="选择目标大屏" clearable style="width: 100%;">
                    <el-option v-for="s in screenList" :key="s.id" :label="s.name" :value="s.id" :disabled="s.id === currentScreenId"></el-option>
                  </el-select>
                </el-form-item>
                <template v-if="selectedZoneData.props.navigateTo.screenId">
                  <el-form-item label="传递数据">
                    <el-switch v-model="selectedZoneData.props.navigateTo.passClickData" active-text="是" inactive-text="否"></el-switch>
                  </el-form-item>
                  <el-form-item label="额外参数">
                    <el-input
                      v-model="selectedZoneData.props.navigateTo.paramsJson"
                      type="textarea"
                      :rows="3"
                      placeholder='{"key": "value"}'
                      style="width: 100%;"
                    />
                  </el-form-item>
                  <el-form-item label="">
                    <el-button size="small" type="primary" plain @click="testNavigateTo(selectedZoneData.props.navigateTo)">测试跳转</el-button>
                  </el-form-item>
                </template>
              </div>
            </div>

            <!-- 数据源配置 -->
            <div v-if="selectedZoneData.components && selectedZoneData.components.length > 0" class="navigate-config-section" style="margin-top: 12px;">
              <div class="navigate-config-header">
                <el-icon :size="16" color="#e6a23c"><Right /></el-icon>
                <span>数据源配置</span>
              </div>
              <div class="navigate-config-body">
                <div v-for="(comp, idx) in selectedZoneData.components" :key="idx" class="navigate-comp-item">
                  <div class="navigate-comp-label">{{ comp.label }}</div>
                  <el-select v-model="comp.dataSource.type" placeholder="数据来源" size="small" style="width: 100%; margin-bottom: 6px;">
                    <el-option label="默认数据" value="mock"></el-option>
                    <el-option label="JSON数据" value="json"></el-option>
                    <el-option label="API接口" value="api"></el-option>
                  </el-select>
                  <template v-if="comp.dataSource?.type === 'json'">
                    <el-input
                      v-model="comp.dataSource.json"
                      type="textarea"
                      :rows="4"
                      placeholder='{"xAxis":[],"series":[]}'
                      style="width: 100%;"
                    />
                  </template>
                  <template v-if="comp.dataSource?.type === 'api'">
                    <el-input v-model="comp.dataSource.api" placeholder="API地址" size="small" style="width: 100%; margin-bottom: 6px;" />
                    <el-select v-model="comp.dataSource.method" size="small" style="width: 100%; margin-bottom: 6px;">
                      <el-option label="GET" value="GET"></el-option>
                      <el-option label="POST" value="POST"></el-option>
                    </el-select>
                    <el-input v-model="comp.dataSource.body" type="textarea" :rows="2" placeholder='POST Body (JSON)' style="width: 100%; margin-bottom: 6px;" />
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span style="color: #999; font-size: 12px; white-space: nowrap;">定时刷新(秒)</span>
                      <el-input-number v-model="comp.dataSource.refreshInterval" :min="0" :max="3600" size="small" style="flex: 1;" />
                    </div>
                  </template>
                  <template v-if="!comp.dataSource?.type || comp.dataSource.type === 'mock'">
                    <span style="color: #999; font-size: 12px;">使用组件内置默认数据</span>
                  </template>
                </div>
              </div>
            </div>

            <!-- 组件跳转配置 -->
            <div v-if="selectedZoneData.components && selectedZoneData.components.length > 0" class="navigate-config-section" style="margin-top: 12px;">
              <div class="navigate-config-header">
                <el-icon :size="16" color="#67c23a"><Right /></el-icon>
                <span>组件跳转（覆盖区域配置）</span>
              </div>
              <div class="navigate-config-body">
                <div v-for="(comp, idx) in selectedZoneData.components" :key="idx" class="navigate-comp-item">
                  <div class="navigate-comp-label">{{ comp.label }}</div>
                  <el-select v-model="comp.navigateTo.screenId" placeholder="使用区域配置" clearable size="small" style="width: 100%; margin-bottom: 6px;">
                    <el-option v-for="s in screenList" :key="s.id" :label="s.name" :value="s.id" :disabled="s.id === currentScreenId"></el-option>
                  </el-select>
                  <template v-if="comp.navigateTo?.screenId">
                    <el-switch v-model="comp.navigateTo.passClickData" size="small" active-text="传数据" inactive-text="不传" style="margin-bottom: 6px;"></el-switch>
                    <el-input
                      v-model="comp.navigateTo.paramsJson"
                      type="textarea"
                      :rows="2"
                      placeholder='{"key": "value"}'
                      style="width: 100%;"
                    />
                  </template>
                </div>
              </div>
            </div>
          </el-form>
        </div>

        <div v-else class="empty-property">
          <el-empty description="请选择布局区域进行配置" :image-size="80"></el-empty>
        </div>
      </div>
    </div>

    <!-- 预览对话框 -->
    <el-dialog v-model="previewVisible" title="大屏预览" width="95%" top="2vh" destroy-on-close>
      <div class="preview-container">
        <div class="preview-layout" :class="'layout-' + currentTemplate">
          <div class="preview-header" :class="{ 'no-padding': headerZone.config.noPadding }" :style="headerPreviewStyle">
            <template v-if="headerZone.component">
              <div class="preview-component">
                <template v-if="headerZone.component.isPreset && headerZone.component.component">
                  <component :is="headerZone.component.component" :title="headerZone.component.label" :dataSource="headerZone.component.dataSource"></component>
                </template>
                <template v-else-if="headerZone.component.isPreset">
                  <div class="mock-chart">
                    <el-icon :size="32"><component :is="headerZone.component.icon"></component></el-icon>
                    <span>{{ headerZone.component.label }}</span>
                  </div>
                </template>
                <template v-else>
                  <component :is="headerZone.component.component"></component>
                </template>
              </div>
            </template>
          </div>
          <div class="preview-body">
            <!-- two-column / three-column -->
            <template v-if="currentTemplate === 'two-column' || currentTemplate === 'three-column'">
              <div
                v-for="(zone, index) in currentLayoutZones"
                :key="index"
                class="preview-zone"
                :style="{ background: zone.props.background, ...getZoneStyle(zone) }"
              >
                <template v-if="zone.components && zone.components.length > 0">
                  <div v-for="(comp, compIndex) in zone.components" :key="compIndex" class="preview-component">
                    <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource"></component></template>
                    <template v-else-if="comp.isPreset"><div class="mock-chart"><el-icon :size="40"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                    <template v-else><component :is="comp.component"></component></template>
                  </div>
                </template>
              </div>
            </template>
            <!-- left-main -->
            <template v-else-if="currentTemplate === 'left-main'">
              <div class="preview-zone" :style="{ background: currentLayoutZones[0]?.props?.background, ...getZoneStyle(currentLayoutZones[0], 1) }">
                <template v-if="currentLayoutZones[0]?.components?.length > 0">
                  <div v-for="(comp, i) in currentLayoutZones[0].components" :key="i" class="preview-component">
                    <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource"></component></template>
                    <template v-else-if="comp.isPreset"><div class="mock-chart"><el-icon :size="40"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                    <template v-else><component :is="comp.component"></component></template>
                  </div>
                </template>
              </div>
              <div class="preview-column">
                <div v-for="idx in [1,2]" :key="idx" class="preview-zone" :style="{ background: currentLayoutZones[idx]?.props?.background, ...getZoneStyle(currentLayoutZones[idx], 2) }">
                  <template v-if="currentLayoutZones[idx]?.components?.length > 0">
                    <div v-for="(comp, i) in currentLayoutZones[idx].components" :key="i" class="preview-component">
                      <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource"></component></template>
                      <template v-else-if="comp.isPreset"><div class="mock-chart"><el-icon :size="40"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                      <template v-else><component :is="comp.component"></component></template>
                    </div>
                  </template>
                </div>
              </div>
            </template>
            <!-- dashboard -->
            <template v-else-if="currentTemplate === 'dashboard'">
              <div class="preview-row">
                <div v-for="idx in [0,1,2]" :key="idx" class="preview-zone" :style="{ background: currentLayoutZones[idx]?.props?.background, ...getZoneStyle(currentLayoutZones[idx]) }">
                  <template v-if="currentLayoutZones[idx]?.components?.length > 0">
                    <div v-for="(comp, i) in currentLayoutZones[idx].components" :key="i" class="preview-component">
                      <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource"></component></template>
                      <template v-else-if="comp.isPreset"><div class="mock-chart"><el-icon :size="40"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                      <template v-else><component :is="comp.component"></component></template>
                    </div>
                  </template>
                </div>
              </div>
              <div class="preview-row">
                <div class="preview-zone" :style="{ background: currentLayoutZones[3]?.props?.background, ...getZoneStyle(currentLayoutZones[3]) }">
                  <template v-if="currentLayoutZones[3]?.components?.length > 0">
                    <div v-for="(comp, i) in currentLayoutZones[3].components" :key="i" class="preview-component">
                      <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource"></component></template>
                      <template v-else-if="comp.isPreset"><div class="mock-chart"><el-icon :size="40"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                      <template v-else><component :is="comp.component"></component></template>
                    </div>
                  </template>
                </div>
              </div>
            </template>
            <!-- four-grid -->
            <template v-else-if="currentTemplate === 'four-grid'">
              <div class="preview-row">
                <div v-for="idx in [0,1]" :key="idx" class="preview-zone" :style="{ background: currentLayoutZones[idx]?.props?.background, ...getZoneStyle(currentLayoutZones[idx]) }">
                  <template v-if="currentLayoutZones[idx]?.components?.length > 0">
                    <div v-for="(comp, i) in currentLayoutZones[idx].components" :key="i" class="preview-component">
                      <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource"></component></template>
                      <template v-else-if="comp.isPreset"><div class="mock-chart"><el-icon :size="40"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                      <template v-else><component :is="comp.component"></component></template>
                    </div>
                  </template>
                </div>
              </div>
              <div class="preview-row">
                <div v-for="idx in [2,3]" :key="idx" class="preview-zone" :style="{ background: currentLayoutZones[idx]?.props?.background, ...getZoneStyle(currentLayoutZones[idx]) }">
                  <template v-if="currentLayoutZones[idx]?.components?.length > 0">
                    <div v-for="(comp, i) in currentLayoutZones[idx].components" :key="i" class="preview-component">
                      <template v-if="comp.isPreset && comp.component"><component :is="comp.component" :title="comp.label" :dataSource="comp.dataSource"></component></template>
                      <template v-else-if="comp.isPreset"><div class="mock-chart"><el-icon :size="40"><component :is="comp.icon"></component></el-icon><span>{{ comp.label }}</span></div></template>
                      <template v-else><component :is="comp.component"></component></template>
                    </div>
                  </template>
                </div>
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
import { Close, Plus, Box, Right } from '@element-plus/icons-vue'
import ChartLine from './presets/ChartLine.vue'
import ChartBar from './presets/ChartBar.vue'
import ChartPie from './presets/ChartPie.vue'
import DataTable from './presets/DataTable.vue'
import TextBlock from './presets/TextBlock.vue'
import ImageBlock from './presets/ImageBlock.vue'

const router = useRouter()

// 预设组件映射：type -> 实际组件
const presetComponentMap = {
  'chart-line': ChartLine,
  'chart-bar': ChartBar,
  'chart-pie': ChartPie,
  'table': DataTable,
  'text': TextBlock,
  'image': ImageBlock
}

// 存储已加载的自定义组件映射
const customComponentMap = shallowRef({})

// 动态导入自定义组件
const customComponents = shallowRef([
  { name: 'test', label: 'Test组件', path: './test.vue' }
])

// 组件宽度配置映射（组件名 -> 固定宽度，不设置则按默认100%展示）
const componentWidthMap = {
  testWidth: 200,
}

// 自定义组件搜索
const customSearchKey = ref('')

const filteredCustomComponents = computed(() => {
  const key = customSearchKey.value.trim().toLowerCase()
  if (!key) return customComponents.value
  return customComponents.value.filter(c => c.label.toLowerCase().includes(key) || c.name.toLowerCase().includes(key))
})

// 从组件对象中提取name属性（<script setup name="xxx">）
const getComponentLabel = (name, component) => {
  if (component) {
    // 优先使用 <script setup name="xxx"> 编译后的 name
    const label = component.name || component.__name
    if (label) return label
  }
  return name
}

// 动态加载BigScreen目录下的所有组件（排除index.vue和display.vue）
const loadCustomComponents = async () => {
  const componentMap = {}
  const loadedComponents = []

  // 使用import.meta.glob动态发现所有.vue文件
  const modules = import.meta.glob('./*.vue')

  for (const path in modules) {
    const fileName = path.replace(/^\.\//, '').replace(/\.vue$/, '')

    // 排除index和display
    if (fileName === 'index' || fileName === 'display') continue

    try {
      const module = await modules[path]()
      componentMap[fileName] = module.default
      loadedComponents.push({
        name: fileName,
        label: getComponentLabel(fileName, module.default),
        isPreset: false,
        width: componentWidthMap[fileName] || null
      })
    } catch (e) {
      console.error(`加载组件 ${fileName} 失败:`, e)
    }
  }

  customComponentMap.value = componentMap
  customComponents.value = loadedComponents
}
loadCustomComponents()

// 大屏列表管理
const screenList = ref([])
const currentScreenId = ref(null)

const createDefaultNavigateTo = () => ({ screenId: '', passClickData: true, paramsJson: '{}' })

const createDefaultZones = (count = 2) => Array.from({ length: count }, () => ({
  components: [],
  props: { title: '', background: '#1a1a2e', dataSource: 'mock', navigateTo: createDefaultNavigateTo() }
}))

const normalizeComponent = (component) => {
  if (!component || typeof component !== 'object') return component

  const normalized = { ...component }
  // 预设组件：从 presetComponentMap 获取实际 Vue 组件
  if (normalized.isPreset && normalized.type && presetComponentMap[normalized.type]) {
    normalized.component = presetComponentMap[normalized.type]
  }
  // 自定义组件：从 customComponentMap 获取
  if (!normalized.isPreset && normalized.name && customComponentMap.value[normalized.name]) {
    normalized.component = customComponentMap.value[normalized.name]
  }
  // 确保组件有 navigateTo 默认值
  if (!normalized.navigateTo) {
    normalized.navigateTo = createDefaultNavigateTo()
  } else {
    normalized.navigateTo = { ...createDefaultNavigateTo(), ...normalized.navigateTo }
  }
  // 确保组件有 dataSource 默认值
  if (!normalized.dataSource) {
    normalized.dataSource = { type: 'mock' }
  } else {
    normalized.dataSource = { type: 'mock', ...normalized.dataSource }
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
      ...(zone.props || {}),
      navigateTo: { ...createDefaultNavigateTo(), ...(zone.props?.navigateTo || {}) }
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
  } catch {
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
        } catch {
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
      headerHeight: 120,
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
  } catch {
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
  } catch {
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
  // 加载头部区域
  const defaultConfig = { noPadding: false, heightMode: 'auto', height: 120 }
  if (screen.headerZone && screen.headerZone.component) {
    headerZone.value = {
      component: normalizeComponent(screen.headerZone.component),
      config: { ...defaultConfig, ...(screen.headerZone.config || {}) }
    }
  } else if (screen.headerZone && Array.isArray(screen.headerZone.components) && screen.headerZone.components.length > 0) {
    headerZone.value = {
      component: normalizeComponent(screen.headerZone.components[0]),
      config: { ...defaultConfig, ...(screen.headerZone.config || {}) }
    }
  } else {
    headerZone.value = { component: null, config: { ...defaultConfig } }
  }
  selectedZoneType.value = null
  selectedZoneIndex.value = null
}

// 重置配置
const resetConfig = () => {
  currentScreenName.value = ''
  currentTemplate.value = 'two-column'
  screenWidth.value = 1920
  screenHeight.value = 1080
  currentLayoutZones.value = createDefaultZones(2)
  headerZone.value = { component: null, config: { noPadding: false, heightMode: 'auto', height: 120 } }
  selectedZoneType.value = null
  selectedZoneIndex.value = null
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
    preview: '<div style="display:flex;flex-direction:column;height:100%;gap:4px"><div style="height:12px;background:#9b59b6;border-radius:2px;"></div><div style="display:flex;flex:1;gap:4px"><div style="flex:1;background:#409eff;border-radius:4px;"></div><div style="flex:1;background:#67c23a;border-radius:4px;"></div></div></div>'
  },
  {
    id: 'three-column',
    name: '三列布局',
    zones: 3,
    preview: '<div style="display:flex;flex-direction:column;height:100%;gap:4px"><div style="height:12px;background:#9b59b6;border-radius:2px;"></div><div style="display:flex;flex:1;gap:4px"><div style="flex:1;background:#409eff;border-radius:4px;"></div><div style="flex:1;background:#e6a23c;border-radius:4px;"></div><div style="flex:1;background:#67c23a;border-radius:4px;"></div></div></div>'
  },
  {
    id: 'left-main',
    name: '左主右副',
    zones: 3,
    preview: '<div style="display:flex;flex-direction:column;height:100%;gap:4px"><div style="height:12px;background:#9b59b6;border-radius:2px;"></div><div style="display:flex;flex:1;gap:4px"><div style="flex:1;background:#409eff;border-radius:4px;"></div><div style="flex:2;display:flex;flex-direction:column;gap:4px"><div style="flex:1;background:#e6a23c;border-radius:4px;"></div><div style="flex:1;background:#67c23a;border-radius:4px;"></div></div></div></div>'
  },
  {
    id: 'dashboard',
    name: '仪表盘',
    zones: 4,
    preview: '<div style="display:flex;flex-direction:column;height:100%;gap:4px"><div style="height:12px;background:#9b59b6;border-radius:2px;"></div><div style="display:grid;grid-template-columns:1fr 1fr 1fr;grid-template-rows:1fr 1fr;flex:1;gap:4px"><div style="background:#409eff;border-radius:4px;"></div><div style="background:#e6a23c;border-radius:4px;"></div><div style="background:#67c23a;border-radius:4px;"></div><div style="grid-column:span 2;background:#f56c6c;border-radius:4px;"></div></div></div>'
  },
  {
    id: 'four-grid',
    name: '四宫格',
    zones: 4,
    preview: '<div style="display:flex;flex-direction:column;height:100%;gap:4px"><div style="height:12px;background:#9b59b6;border-radius:2px;"></div><div style="display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;flex:1;gap:4px"><div style="background:#409eff;border-radius:4px;"></div><div style="background:#67c23a;border-radius:4px;"></div><div style="background:#e6a23c;border-radius:4px;"></div><div style="background:#f56c6c;border-radius:4px;"></div></div></div>'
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
const headerZone = ref({ component: null, config: { noPadding: false, heightMode: 'auto', height: 120 } })
const selectedZoneType = ref(null) // 'header' or 'body'
const selectedZoneIndex = ref(null)
const previewVisible = ref(false)

// 头部布局样式（画布中）
const headerLayoutStyle = computed(() => {
  const style = {}
  if (headerZone.value.config.heightMode === 'fixed' && headerZone.value.config.height) {
    style.height = headerZone.value.config.height + 'px'
  }
  return style
})

// 头部预览样式
const headerPreviewStyle = computed(() => {
  const style = {}
  if (headerZone.value.config.heightMode === 'fixed' && headerZone.value.config.height) {
    style.height = headerZone.value.config.height + 'px'
  }
  return style
})

// 获取区域内组件的固定宽度（取最大值）
const getZoneFixedWidth = (zone) => {
  if (!zone.components || zone.components.length === 0) return 0
  return zone.components.reduce((max, comp) => {
    const w = comp.width || componentWidthMap[comp.name] || 0
    return w > max ? w : max
  }, 0)
}

// 获取区域样式（根据组件宽度自适应区域宽度）
// defaultFlex: 没有固定宽度时的默认flex值
const getZoneStyle = (zone, defaultFlex = 1) => {
  if (!zone) return {}
  const style = {}
  const fixedWidth = getZoneFixedWidth(zone)
  if (fixedWidth) {
    style.width = fixedWidth + 'px'
    style.flex = 'none'
    style.minWidth = fixedWidth + 'px'
  } else {
    style.flex = defaultFlex
  }
  return style
}

// 选中的区域数据
const selectedZoneData = computed(() => {
  if (selectedZoneType.value !== 'body' || selectedZoneIndex.value === null) return null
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
  selectedZoneType.value = null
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
  // 确保组件有 navigateTo 默认值
  if (!component.navigateTo) {
    component.navigateTo = createDefaultNavigateTo()
  }
  currentLayoutZones.value[index].components.push(component)
  selectedZoneIndex.value = index
}

// 选择头部区域
const selectHeaderZone = () => {
  selectedZoneType.value = 'header'
  selectedZoneIndex.value = null
}

// 头部区域放置组件（只能放一个，替换已有的）
const handleHeaderDrop = (event) => {
  event.preventDefault()
  const componentData = event.dataTransfer.getData('component')
  if (!componentData) return

  const component = JSON.parse(componentData)

  if (!component.isPreset && component.name && customComponentMap.value[component.name]) {
    component.component = customComponentMap.value[component.name]
  }

  // 直接替换为新的组件，保留config
  headerZone.value = { ...headerZone.value, component }
  selectedZoneType.value = 'header'
  selectedZoneIndex.value = null
}

// 移除头部区域中的组件
const removeHeaderComponent = () => {
  headerZone.value = { ...headerZone.value, component: null }
  if (selectedZoneType.value === 'header') {
    selectedZoneType.value = null
  }
}

// 选择区域
const selectZone = (index) => {
  selectedZoneType.value = 'body'
  selectedZoneIndex.value = index
}

// 移除区域中的指定组件
const removeZoneComponent = (zoneIndex, compIndex) => {
  currentLayoutZones.value[zoneIndex].components.splice(compIndex, 1)
  if (selectedZoneType.value === 'body' && selectedZoneIndex.value === zoneIndex && currentLayoutZones.value[zoneIndex].components.length === 0) {
    selectedZoneType.value = null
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
    screenList.value[screenIndex].headerZone = serializeHeaderZone()
    screenList.value[screenIndex].zones = serializeZones(currentLayoutZones.value)

    const saved = await saveScreenList()
    if (saved) {
      ElMessage.success('配置保存成功，并已写入 screens.json')
    } else {
      ElMessage.warning('配置已保存到本地缓存，但未能写入 screens.json')
    }
  }
}

// 跳转到指定大屏的通用函数
const navigateToScreen = (screenIdOrName) => {
  const screen = screenList.value.find(s => s.id === screenIdOrName || s.name === screenIdOrName)
  if (!screen) {
    ElMessage.warning(`未找到大屏: ${screenIdOrName}`)
    return
  }
  router.push({ path: '/big-screen-display', query: { screenId: screen.id } })
}

// 测试跳转
const testNavigateTo = (navigateTo) => {
  if (!navigateTo.screenId) {
    ElMessage.warning('请先选择目标大屏')
    return
  }
  navigateToScreen(navigateTo.screenId)
}

const goToDisplay = () => {
  router.push('/big-screen-display')
}

// 序列化头部区域
const serializeHeaderZone = () => {
  const result = {
    component: null,
    config: { ...headerZone.value.config }
  }
  if (headerZone.value.component) {
    const serialized = { ...headerZone.value.component }
    delete serialized.component
    result.component = serialized
  }
  return result
}

// 预览
const handlePreview = () => {
  const hasBodyComponent = currentLayoutZones.value.some(z => z.components && z.components.length > 0)
  const hasHeaderComponent = !!headerZone.value.component
  if (!hasBodyComponent && !hasHeaderComponent) {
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
  headerZone.value = { component: null, config: { noPadding: false, heightMode: 'auto', height: 120 } }
  selectedZoneType.value = null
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
    overflow: hidden;
    display: flex;
    flex-direction: column;

    .layout-header {
      background: #16213e;
      border: 2px dashed #333;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      margin-bottom: 20px;
      min-height: 60px;
      width: 100%;
      cursor: pointer;
      transition: all 0.3s;
      overflow: hidden;

      &:hover {
        border-color: #e6a23c;
      }

      &.selected-zone {
        border-color: #e6a23c;
        border-style: solid;
        box-shadow: 0 0 8px rgba(230, 162, 60, 0.3);
      }

      &.has-component {
        border-style: solid;
        border-color: #67c23a;
        justify-content: flex-start;
        align-items: stretch;
      }

      &.no-padding {
        padding: 0;
        border-radius: 0;
        margin-left: -16px;
        margin-right: -16px;
        width: calc(100% + 32px);
      }

      .header-component-item {
        width: 100%;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 40px;

        .component-content {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 6px;
          color: #e6a23c;

          span {
            font-size: 12px;
          }
        }

        .custom-component-wrapper {
          width: 100%;
        }

        .component-actions {
          position: absolute;
          top: 2px;
          right: 2px;
        }
      }

      .zone-empty {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 6px;
        color: #666;

        span {
          font-size: 13px;
        }
      }
    }

    .layout-body {
      flex: 1;
      min-height: 0;
      overflow: hidden;
    }

    // 双列布局
    &.layout-two-column,
    &.layout-three-column {
      .layout-body {
        display: flex;
        gap: 20px;
        height: 100%;
      }
    }

    // 左主右副
    &.layout-left-main {
      .layout-body {
        display: flex;
        gap: 20px;
        height: 100%;
      }
    }

    // 仪表盘 / 四宫格
    &.layout-dashboard,
    &.layout-four-grid {
      .layout-body {
        display: flex;
        flex-direction: column;
        gap: 20px;
        height: 100%;
      }
    }

    .layout-row {
      display: flex;
      flex: 1;
      gap: 20px;
      min-height: 0;
    }

    .layout-column {
      flex: 2;
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-height: 0;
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
    min-height: 120px;
    padding: 16px;
    overflow: auto;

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
        position: relative;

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

// 跳转配置区域样式
.navigate-config-section {
  background: #0f1a2e;
  border: 1px solid #2a3a5e;
  border-radius: 8px;
  overflow: hidden;
  margin-top: 12px;

  .navigate-config-header {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 14px;
    background: linear-gradient(135deg, #16213e 0%, #1a2744 100%);
    border-bottom: 1px solid #2a3a5e;
    color: #e0e6f0;
    font-size: 14px;
    font-weight: 500;
  }

  .navigate-config-body {
    padding: 12px 14px;

    .el-form-item {
      margin-bottom: 12px;
    }
  }

  .navigate-comp-item {
    padding: 10px;
    background: #16213e;
    border: 1px solid #2a3a5e;
    border-radius: 6px;
    margin-bottom: 8px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  .navigate-comp-label {
    color: #67c23a;
    font-size: 13px;
    font-weight: 500;
    margin-bottom: 8px;
    padding-bottom: 6px;
    border-bottom: 1px solid #2a3a5e;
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
    flex-direction: column;
    gap: 20px;

    .preview-header {
      background: #16213e;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      width: 100%;
      padding: 0 16px;
      gap: 16px;

      &.no-padding {
        padding: 0;
        border-radius: 0;
      }

      .preview-component {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;

        .mock-chart {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          color: #e6a23c;

          span {
            font-size: 14px;
          }
        }
      }
    }

    .preview-body {
      flex: 1;
      min-height: 0;
    }

    &.layout-two-column,
    &.layout-three-column {
      .preview-body {
        display: flex;
        gap: 20px;
        height: 100%;
      }
    }

    &.layout-left-main {
      .preview-body {
        display: flex;
        gap: 20px;
        height: 100%;
      }
    }

    &.layout-dashboard,
    &.layout-four-grid {
      .preview-body {
        display: flex;
        flex-direction: column;
        gap: 20px;
        height: 100%;
      }
    }

    .preview-row {
      display: flex;
      flex: 1;
      gap: 20px;
      min-height: 0;
    }

    .preview-column {
      flex: 2;
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-height: 0;
    }
  }

  .preview-zone {
    background: #1a1a2e;
    border-radius: 8px;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 0;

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

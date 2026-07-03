<template>
  <div class="preset-text-block">
    <div class="text-title" v-if="title">{{ title }}</div>
    <div v-if="loading" class="text-loading">加载中...</div>
    <div v-else-if="error" class="text-error">{{ error }}</div>
    <div v-else class="text-content">
      <div class="stat-item" v-for="(item, i) in statItems" :key="i">
        <div class="stat-value" :style="{ color: item.color || '#409eff' }">{{ item.value }}</div>
        <div class="stat-label">{{ item.label }}</div>
      </div>
    </div>
    <div class="text-desc" v-if="description">{{ description }}</div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useDataSource } from './useDataSource'

const props = defineProps({
  title: { type: String, default: '数据指标' },
  description: { type: String, default: '' },
  dataSource: { type: Object, default: () => null }
})

const defaultData = {
  items: [
    { label: '总用户数', value: '12,345', color: '#409eff' },
    { label: '活跃用户', value: '8,901', color: '#67c23a' },
    { label: '今日新增', value: '256', color: '#e6a23c' },
    { label: '转化率', value: '23.5%', color: '#f56c6c' }
  ]
}

const { data, loading, error } = useDataSource(props, defaultData)
const statItems = computed(() => data.value?.items || defaultData.items)
</script>

<style scoped>
.preset-text-block { width: 100%; height: 100%; display: flex; flex-direction: column; padding: 12px; box-sizing: border-box; }
.text-title { color: #e0e6f0; font-size: 14px; font-weight: 500; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid #2a3a5e; }
.text-content { flex: 1; display: flex; flex-wrap: wrap; gap: 12px; align-content: flex-start; }
.stat-item { flex: 1; min-width: 80px; display: flex; flex-direction: column; align-items: center; padding: 12px 8px; background: rgba(255,255,255,0.03); border-radius: 8px; border: 1px solid rgba(42,58,94,0.5); transition: all 0.3s; }
.stat-item:hover { background: rgba(64,158,255,0.08); border-color: rgba(64,158,255,0.3); }
.stat-value { font-size: 24px; font-weight: 700; margin-bottom: 4px; font-family: 'DIN Alternate','Helvetica Neue',monospace; }
.stat-label { font-size: 12px; color: #999; }
.text-desc { color: #999; font-size: 12px; margin-top: 10px; padding-top: 8px; border-top: 1px solid #2a3a5e; }
.text-loading, .text-error { flex: 1; display: flex; align-items: center; justify-content: center; color: #999; font-size: 13px; }
.text-error { color: #f56c6c; }
</style>

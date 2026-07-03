<template>
  <div class="preset-chart-pie">
    <div v-if="loading" class="chart-loading">加载中...</div>
    <div v-else-if="error" class="chart-error">{{ error }}</div>
    <div class="chart-ref" ref="chartRef"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { useDataSource } from './useDataSource'

const props = defineProps({
  title: { type: String, default: '饼图' },
  dataSource: { type: Object, default: () => null }
})

const chartRef = ref(null)
let chartInstance = null

const defaultData = {
  items: [
    { name: '直接访问', value: 335 },
    { name: '邮件营销', value: 210 },
    { name: '联盟广告', value: 274 },
    { name: '视频广告', value: 235 },
    { name: '搜索引擎', value: 500 }
  ]
}

const { data, loading, error } = useDataSource(props, defaultData)

const getOption = () => {
  const d = data.value
  return {
    backgroundColor: 'transparent',
    title: { text: props.title, textStyle: { color: '#e0e6f0', fontSize: 14, fontWeight: 500 }, left: 10, top: 5 },
    tooltip: { trigger: 'item', backgroundColor: 'rgba(0,0,0,0.7)', borderColor: '#333', textStyle: { color: '#fff' }, formatter: '{b}: {c} ({d}%)' },
    legend: { orient: 'vertical', right: 10, top: 'center', textStyle: { color: '#999', fontSize: 12 } },
    series: [{
      type: 'pie', radius: ['40%', '70%'], center: ['40%', '55%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 6, borderColor: '#1a1a2e', borderWidth: 2 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold', color: '#fff' } },
      labelLine: { show: false },
      data: d.items || [],
      color: ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399', '#9b59b6', '#1abc9c']
    }]
  }
}

const initChart = () => { if (!chartRef.value) return; chartInstance = echarts.init(chartRef.value); chartInstance.setOption(getOption()) }
const handleResize = () => chartInstance?.resize()

onMounted(() => { nextTick(() => initChart()); window.addEventListener('resize', handleResize); if (chartRef.value && window.ResizeObserver) new ResizeObserver(handleResize).observe(chartRef.value) })
onUnmounted(() => { window.removeEventListener('resize', handleResize); chartInstance?.dispose() })
watch(data, () => { chartInstance ? chartInstance.setOption(getOption()) : nextTick(() => initChart()) }, { deep: true })
</script>

<style scoped>
.preset-chart-pie { width: 100%; height: 100%; min-height: 200px; position: relative; }
.chart-ref { width: 100%; height: 100%; }
.chart-loading, .chart-error { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: #999; font-size: 13px; z-index: 1; }
.chart-error { color: #f56c6c; }
</style>

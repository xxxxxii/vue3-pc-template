<template>
  <div class="preset-chart-bar">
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
  title: { type: String, default: '柱状图' },
  dataSource: { type: Object, default: () => null }
})

const chartRef = ref(null)
let chartInstance = null

const defaultData = {
  xAxis: ['1月', '2月', '3月', '4月', '5月', '6月'],
  series: [
    { name: '销售额', data: [320, 450, 380, 520, 410, 600] },
    { name: '利润', data: [120, 180, 150, 210, 160, 240] }
  ]
}

const { data, loading, error } = useDataSource(props, defaultData)

const getOption = () => {
  const d = data.value
  const colors = ['#409eff', '#e6a23c']
  return {
    backgroundColor: 'transparent',
    title: { text: props.title, textStyle: { color: '#e0e6f0', fontSize: 14, fontWeight: 500 }, left: 10, top: 5 },
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(0,0,0,0.7)', borderColor: '#333', textStyle: { color: '#fff' } },
    legend: { data: d.series?.map(s => s.name) || [], textStyle: { color: '#999' }, top: 5, right: 10 },
    grid: { top: 40, left: 10, right: 20, bottom: 10, containLabel: true },
    xAxis: { type: 'category', data: d.xAxis || [], axisLine: { lineStyle: { color: '#2a3a5e' } }, axisLabel: { color: '#999', fontSize: 11 }, axisTick: { show: false } },
    yAxis: { type: 'value', axisLine: { show: false }, axisLabel: { color: '#999', fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(42,58,94,0.5)' } } },
    series: (d.series || []).map((s, i) => ({
      name: s.name, type: 'bar', data: s.data, barWidth: '30%',
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: colors[i % colors.length] },
          { offset: 1, color: colors[i % colors.length] + '66' }
        ]),
        borderRadius: [4, 4, 0, 0]
      }
    }))
  }
}

const initChart = () => { if (!chartRef.value) return; chartInstance = echarts.init(chartRef.value); chartInstance.setOption(getOption()) }
const handleResize = () => chartInstance?.resize()

onMounted(() => { nextTick(() => initChart()); window.addEventListener('resize', handleResize); if (chartRef.value && window.ResizeObserver) new ResizeObserver(handleResize).observe(chartRef.value) })
onUnmounted(() => { window.removeEventListener('resize', handleResize); chartInstance?.dispose() })
watch(data, () => { chartInstance ? chartInstance.setOption(getOption()) : nextTick(() => initChart()) }, { deep: true })
</script>

<style scoped>
.preset-chart-bar { width: 100%; height: 100%; min-height: 200px; position: relative; }
.chart-ref { width: 100%; height: 100%; }
.chart-loading, .chart-error { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: #999; font-size: 13px; z-index: 1; }
.chart-error { color: #f56c6c; }
</style>

<template>
  <div class="preset-chart-line">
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
  title: { type: String, default: '折线图' },
  dataSource: { type: Object, default: () => null }
})

const chartRef = ref(null)
let chartInstance = null

const defaultData = {
  xAxis: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  series: [
    { name: '收入', data: [820, 932, 901, 934, 1290, 1330, 1320, 1450, 1200, 980, 860, 950] },
    { name: '支出', data: [620, 732, 701, 734, 1090, 1130, 1120, 1250, 1000, 780, 660, 750] }
  ]
}

const { data, loading, error } = useDataSource(props, defaultData)

const getOption = () => {
  const d = data.value
  return {
    backgroundColor: 'transparent',
    title: {
      text: props.title,
      textStyle: { color: '#e0e6f0', fontSize: 14, fontWeight: 500 },
      left: 10, top: 5
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(0,0,0,0.7)',
      borderColor: '#333',
      textStyle: { color: '#fff' }
    },
    legend: {
      data: d.series?.map(s => s.name) || [],
      textStyle: { color: '#999' },
      top: 5, right: 10
    },
    grid: { top: 40, left: 10, right: 20, bottom: 10, containLabel: true },
    xAxis: {
      type: 'category',
      data: d.xAxis || [],
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#2a3a5e' } },
      axisLabel: { color: '#999', fontSize: 11 },
      axisTick: { show: false }
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisLabel: { color: '#999', fontSize: 11 },
      splitLine: { lineStyle: { color: 'rgba(42,58,94,0.5)' } }
    },
    series: (d.series || []).map((s, i) => ({
      name: s.name,
      type: 'line',
      smooth: true,
      data: s.data,
      lineStyle: { width: 2 },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: i === 0 ? 'rgba(64,158,255,0.3)' : 'rgba(103,194,58,0.3)' },
          { offset: 1, color: 'transparent' }
        ])
      },
      itemStyle: { color: i === 0 ? '#409eff' : '#67c23a' }
    }))
  }
}

const initChart = () => {
  if (!chartRef.value) return
  chartInstance = echarts.init(chartRef.value)
  chartInstance.setOption(getOption())
}

const handleResize = () => chartInstance?.resize()

onMounted(() => {
  nextTick(() => initChart())
  window.addEventListener('resize', handleResize)
  if (chartRef.value && window.ResizeObserver) {
    new ResizeObserver(handleResize).observe(chartRef.value)
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
})

watch(data, () => {
  if (chartInstance) {
    chartInstance.setOption(getOption())
  } else {
    nextTick(() => initChart())
  }
}, { deep: true })
</script>

<style scoped>
.preset-chart-line {
  width: 100%;
  height: 100%;
  min-height: 200px;
  position: relative;
}
.chart-ref {
  width: 100%;
  height: 100%;
}
.chart-loading, .chart-error {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #999;
  font-size: 13px;
  z-index: 1;
}
.chart-error {
  color: #f56c6c;
}
</style>

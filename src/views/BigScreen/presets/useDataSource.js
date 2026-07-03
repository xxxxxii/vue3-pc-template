import { ref, watch, onUnmounted } from 'vue'

/**
 * 数据源 composable - 支持 mock/json/api 三种数据来源
 * @param {Object} props - 组件 props，需包含 dataSource
 * @param {Object} defaultData - 默认 mock 数据
 * @returns {{ data: Ref, loading: Ref, error: Ref, refresh: Function }}
 */
export function useDataSource(props, defaultData) {
  const data = ref(defaultData)
  const loading = ref(false)
  const error = ref(null)
  let timer = null

  const fetchData = async () => {
    const ds = props.dataSource
    if (!ds || ds.type === 'mock' || (!ds.type && !ds.json && !ds.api)) {
      // mock 模式：使用默认数据
      data.value = defaultData
      return
    }

    if (ds.type === 'json' && ds.json) {
      // JSON 模式：解析 JSON 字符串
      try {
        loading.value = true
        const parsed = JSON.parse(ds.json)
        data.value = parsed
        error.value = null
      } catch (e) {
        console.error('JSON 数据解析失败:', e)
        error.value = 'JSON 解析失败: ' + e.message
        data.value = defaultData
      } finally {
        loading.value = false
      }
      return
    }

    if (ds.type === 'api' && ds.api) {
      // API 模式：请求接口
      try {
        loading.value = true
        const method = (ds.method || 'GET').toUpperCase()
        const headers = { 'Content-Type': 'application/json', ...(ds.headers || {}) }
        const options = { method, headers }

        if (method === 'POST' && ds.body) {
          options.body = JSON.stringify(ds.body)
        }

        const response = await fetch(ds.api, options)
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const result = await response.json()

        // 支持接口返回 { code, data } 或直接返回数据
        data.value = result.data !== undefined ? result.data : result
        error.value = null
      } catch (e) {
        console.error('API 请求失败:', e)
        error.value = 'API 请求失败: ' + e.message
        data.value = defaultData
      } finally {
        loading.value = false
      }
      return
    }

    // 兜底
    data.value = defaultData
  }

  // 初始加载
  fetchData()

  // 定时刷新
  const startAutoRefresh = () => {
    stopAutoRefresh()
    const interval = props.dataSource?.refreshInterval
    if (interval && interval > 0) {
      timer = setInterval(fetchData, interval * 1000)
    }
  }

  const stopAutoRefresh = () => {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  // 监听数据源变化
  watch(() => props.dataSource, () => {
    fetchData()
    startAutoRefresh()
  }, { deep: true })

  // 启动自动刷新
  startAutoRefresh()

  // 清理
  onUnmounted(() => {
    stopAutoRefresh()
  })

  return {
    data,
    loading,
    error,
    refresh: fetchData
  }
}

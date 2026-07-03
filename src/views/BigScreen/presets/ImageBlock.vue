<template>
  <div class="preset-image-block">
    <div class="image-title" v-if="title">{{ title }}</div>
    <div v-if="loading" class="image-loading">加载中...</div>
    <div v-else-if="error" class="image-error">{{ error }}</div>
    <div v-else class="image-wrapper">
      <img v-if="imageSrc" :src="imageSrc" :alt="title" @error="onImageError" />
      <div v-else class="image-placeholder">
        <el-icon :size="48"><Picture /></el-icon>
        <span>图片组件</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Picture } from '@element-plus/icons-vue'
import { useDataSource } from './useDataSource'

const props = defineProps({
  title: { type: String, default: '图片' },
  src: { type: String, default: '' },
  dataSource: { type: Object, default: () => null }
})

const defaultData = { src: '' }

const { data, loading, error } = useDataSource(props, defaultData)

const imageSrc = computed(() => {
  if (props.src) return props.src
  return data.value?.src || ''
})

const onImageError = (e) => { e.target.style.display = 'none' }
</script>

<style scoped>
.preset-image-block { width: 100%; height: 100%; display: flex; flex-direction: column; padding: 8px; box-sizing: border-box; }
.image-title { color: #e0e6f0; font-size: 14px; font-weight: 500; margin-bottom: 8px; padding-left: 4px; }
.image-wrapper { flex: 1; overflow: hidden; border-radius: 8px; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,0.02); min-height: 100px; }
.image-wrapper img { width: 100%; height: 100%; object-fit: cover; border-radius: 8px; }
.image-placeholder { display: flex; flex-direction: column; align-items: center; gap: 12px; color: #666; }
.image-placeholder span { font-size: 14px; }
.image-loading, .image-error { flex: 1; display: flex; align-items: center; justify-content: center; color: #999; font-size: 13px; }
.image-error { color: #f56c6c; }
</style>

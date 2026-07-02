<script setup>
defineOptions({name: 'App'})
import {ElConfigProvider} from 'element-plus'
// import zhCn from 'element-plus/es/locale/lang/zh-cn'
</script>

<template>
  <ElConfigProvider>
    <RouterView />
  </ElConfigProvider>
</template>

<style scoped>

</style>

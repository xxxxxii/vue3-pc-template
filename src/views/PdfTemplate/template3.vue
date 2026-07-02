<template>
  <div class="pdf-container">
    <PdfPreviewApp width="100%" :height="`calc(100vh - 112px)`" :src="jsPdf" />
  </div>
</template>
    <script setup>
import PdfPreviewApp from '@/components/PdfPreviewApp/index.vue';
import jsPdf from "/pdf/test.pdf"; // 本地地址

</script>
<style scoped>
.pdf-container {
  overflow: auto;
}
</style>

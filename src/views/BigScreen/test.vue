<template>
  <div class="test">
    test
    <el-button type="primary" @click="handleClick">跳转测试</el-button>
  </div>
</template>

<script setup>
import { inject } from "vue";
const navigateToScreen = inject("navigateToScreen");
// 点击数据时跳转到另一个大屏
const handleClick = () => {
  // 处理点击事件
  navigateToScreen("测试详情跳转", { region: "华东" });
};
</script>

<style scoped lang="scss">
.test {
  background-color: rgb(133, 133, 133);
  width: 100%;
  height: 120px;
}
</style>

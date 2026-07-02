<template>
  <div class="page-wrapper">
    <div class="main-card">
      <!-- 头部 -->
      <div class="card-header">
        <h1>📋 跨页数据选择器</h1>
        <p>支持分页多选、跨页保留选中状态、默认数据回显 — 基于 Element Plus Table + Dialog</p>
      </div>
      <div class="card-body">
        <!-- 统计栏 -->
        <div class="stats-bar">
          <div class="stat-item">
            <div class="stat-icon purple">
              <el-icon><User /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ confirmedSelection.length }}</div>
              <div class="stat-label">已选数据</div>
            </div>
          </div>
          <div class="stat-item">
            <div class="stat-icon blue">
              <el-icon><DataLine /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ allData.length }}</div>
              <div class="stat-label">可选数据总量</div>
            </div>
          </div>
          <div class="stat-item">
            <div class="stat-icon green">
              <el-icon><CircleCheck /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ confirmedSelection.filter(i => i.status === 1).length }}</div>
              <div class="stat-label">正常状态</div>
            </div>
          </div>
        </div>
        <!-- 已选数据列表 -->
        <div class="selected-section">
          <div class="section-title">
            <h3>
              已选数据
              <span class="count-badge">{{ confirmedSelection.length }} 条</span>
            </h3>
            <el-button
              v-if="confirmedSelection.length > 0"
              type="danger"
              text
              size="small"
              @click="clearAll"
            >
              <el-icon><Delete /></el-icon>&nbsp;清空
            </el-button>
          </div>
          <div class="selected-list" :class="{ empty: confirmedSelection.length === 0 }">
            <div
              v-for="item in confirmedSelection"
              :key="item.id"
              class="selected-tag"
            >
              <div class="tag-avatar">{{ item.name.charAt(0) }}</div>
              <span class="tag-name">{{ item.name }}</span>
              <span class="tag-dept">· {{ item.department }}</span>
              <button class="tag-close" @click="removeSelected(item)">✕</button>
            </div>
          </div>
        </div>
        <!-- 操作按钮 -->
        <div class="action-bar">
          <el-button type="primary" size="large" round @click="openDialog">
            <el-icon><Plus /></el-icon>&nbsp;&nbsp;选择数据
          </el-button>
          <div class="spacer"></div>
          <el-button size="large" plain round @click="showResult">
            <el-icon><View /></el-icon>&nbsp;&nbsp;查看 JSON
          </el-button>
        </div>
      </div>
    </div>

    <!-- 数据选择弹窗组件 -->
    <DataSelectorDialog
      v-model="dialogVisible"
      :data="allData"
      :default-selected="confirmedSelection"
      @confirm="handleDialogConfirm"
    />

    <!-- JSON 结果弹窗 -->
    <el-dialog v-model="resultVisible" title="选中数据 JSON" width="600px">
      <el-input
        type="textarea"
        :model-value="JSON.stringify(confirmedSelection, null, 2)"
        :rows="18"
        readonly
      />
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { User, DataLine, CircleCheck, Delete, Plus, View } from '@element-plus/icons-vue'
import DataSelectorDialog from '@/components/selectDialog/index.vue'

// ========== 模拟全量数据 ==========
const allData = ref([])
const generateData = () => {
  const departments = ['研发部', '市场部', '销售部', '人事部', '财务部', '运营部']
  const roles = ['管理员', '编辑', '访客']
  const surnames = ['张','李','王','赵','钱','孙','周','吴','郑','冯','陈','楚','魏','蒋','沈','韩']
  const names = ['伟','芳','娜','敏','静','丽','强','磊','军','洋','勇','艳','杰','娟','涛','明','超','霞','平','刚','桂','英','华','健','燕']
  const list = []
  for (let i = 1; i <= 56; i++) {
    list.push({
      id: i,
      name: surnames[i % surnames.length] + names[i % names.length] + (i > 24 ? i : ''),
      department: departments[i % departments.length],
      email: `user${i}@company.com`,
      phone: `138${String(10000000 + i * 137).slice(-8)}`,
      role: roles[i % roles.length],
      status: i % 5 === 0 ? 0 : 1,
      createTime: `2024-${String((i % 12) + 1).padStart(2,'0')}-${String((i % 28) + 1).padStart(2,'0')}`
    })
  }
  return list
}

// ========== 外部已确认选中的数据 ==========
const confirmedSelection = ref([])

// ========== 弹窗状态 ==========
const dialogVisible = ref(false)
const resultVisible = ref(false)

// ========== 打开弹窗 ==========
const openDialog = () => {
  dialogVisible.value = true
}

// ========== 弹窗确认 ==========
const handleDialogConfirm = (selection) => {
  confirmedSelection.value = [...selection]
}

// ========== 外部删除已选 ==========
const removeSelected = (item) => {
  confirmedSelection.value = confirmedSelection.value.filter(s => s.id !== item.id)
}

const clearAll = () => {
  confirmedSelection.value = []
}

// ========== 查看结果 ==========
const showResult = () => {
  resultVisible.value = true
}

// ========== 初始化 ==========
onMounted(() => {
  allData.value = generateData()
  // 预设 3 条默认选中数据（id=3 在第 1 页，id=15 在第 2 页，id=25 在第 3 页）
  const defaultIds = [3, 15, 25]
  confirmedSelection.value = allData.value.filter(item => defaultIds.includes(item.id))
})
</script>

<style scoped>
:root {
  --primary-gradient: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  --card-shadow: 0 8px 32px rgba(0, 0, 0, 0.08);
  --card-shadow-hover: 0 12px 40px rgba(0, 0, 0, 0.12);
  --radius-lg: 16px;
  --radius-md: 10px;
  --radius-sm: 8px;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.page-wrapper {
  max-width: 1100px;
  margin: 0 auto;
}

/* ===== 主页面卡片 ===== */
.main-card {
  background: #fff;
  border-radius: var(--radius-lg);
  box-shadow: var(--card-shadow);
  overflow: hidden;
}

.card-header {
  background: var(--primary-gradient);
  padding: 32px 36px;
  color: #fff;
}

.card-header h1 {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 8px;
  letter-spacing: 1px;
}

.card-header p {
  font-size: 14px;
  opacity: 0.85;
  line-height: 1.6;
}

.card-body {
  padding: 28px 36px 36px;
}

/* ===== 统计栏 ===== */
.stats-bar {
  display: flex;
  gap: 16px;
  margin-bottom: 28px;
}

.stat-item {
  flex: 1;
  background: linear-gradient(135deg, #f5f7fa 0%, #e8ecf3 100%);
  border-radius: var(--radius-md);
  padding: 18px 20px;
  display: flex;
  align-items: center;
  gap: 14px;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

.stat-item:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.07);
}

.stat-icon {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: #fff;
}

.stat-icon.purple { background: linear-gradient(135deg, #667eea, #764ba2); }
.stat-icon.blue   { background: linear-gradient(135deg, #4facfe, #00f2fe); }
.stat-icon.green  { background: linear-gradient(135deg, #43e97b, #38f9d7); }

.stat-info .stat-value {
  font-size: 26px;
  font-weight: 700;
  color: #1a1a2e;
  line-height: 1.2;
}

.stat-info .stat-label {
  font-size: 13px;
  color: #909399;
  margin-top: 2px;
}

/* ===== 已选数据区域 ===== */
.selected-section {
  margin-bottom: 24px;
}

.section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.section-title h3 {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a2e;
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-title h3 .count-badge {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  font-size: 12px;
  padding: 2px 10px;
  border-radius: 20px;
  font-weight: 600;
}

.selected-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  min-height: 48px;
  padding: 16px;
  background: #f8f9fc;
  border: 1px dashed #dcdfe6;
  border-radius: var(--radius-md);
}

.selected-list.empty::before {
  content: '暂未选择任何数据，点击下方按钮添加';
  color: #c0c4cc;
  font-size: 14px;
  line-height: 16px;
}

.selected-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 20px;
  padding: 6px 8px 6px 12px;
  font-size: 13px;
  transition: all 0.2s ease;
  animation: tagIn 0.3s ease;
}

@keyframes tagIn {
  from { opacity: 0; transform: scale(0.8); }
  to   { opacity: 1; transform: scale(1); }
}

.selected-tag:hover {
  border-color: #667eea;
  box-shadow: 0 2px 12px rgba(102, 126, 234, 0.15);
}

.tag-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--primary-gradient);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tag-name {
  color: #303133;
  font-weight: 500;
}

.tag-dept {
  color: #909399;
  font-size: 12px;
}

.tag-close {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: none;
  background: #f0f0f0;
  color: #909399;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  font-size: 12px;
}

.tag-close:hover {
  background: #f56c6c;
  color: #fff;
}

/* ===== 操作按钮 ===== */
.action-bar {
  display: flex;
  gap: 12px;
  align-items: center;
}

.action-bar .spacer { flex: 1; }

/* 响应式 */
@media (max-width: 768px) {
  .stats-bar { flex-direction: column; }
  .card-header { padding: 24px 20px; }
  .card-body { padding: 20px; }
}
</style>

<template>
  <el-dialog
    :model-value="modelValue"
    @update:model-value="handleUpdateVisible"
    title="选择数据"
    width="900px"
    top="6vh"
    class="select-dialog"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <!-- 弹窗头部 -->
    <div class="dialog-header-bar">
      <p>支持跨页选择，已选数据自动保留</p>
    </div>
    <!-- 搜索栏 -->
    <div class="search-bar" style="margin-top: 18px">
      <el-input
        v-model="searchName"
        placeholder="搜索姓名"
        clearable
        :prefix-icon="Search"
        @keyup.enter="handleSearch"
        @clear="handleSearch"
      />
      <el-select
        v-model="searchDept"
        placeholder="选择部门"
        clearable
        @change="handleSearch"
      >
        <el-option
          v-for="d in departmentOptions"
          :key="d"
          :label="d"
          :value="d"
        />
      </el-select>
      <el-button type="primary" @click="handleSearch">
        <el-icon><Search /></el-icon>&nbsp;查询
      </el-button>
      <el-button @click="handleResetSearch">
        <el-icon><Refresh /></el-icon>&nbsp;重置
      </el-button>
    </div>
    <!-- 表格 -->
    <el-table
      ref="tableRef"
      :data="tableData"
      v-loading="loading"
      row-key="id"
      border
      stripe
      height="400"
      class="data-table"
      @selection-change="handleSelectionChange"
    >
      <el-table-column
        type="selection"
        width="55"
        :reserve-selection="true"
        align="center"
      />
      <el-table-column label="人员" min-width="180">
        <template #default="{ row }">
          <div class="user-cell">
            <div
              class="user-avatar"
              :style="{ background: getAvatarGradient(row.id) }"
            >
              {{ row.name.charAt(0) }}
            </div>
            <div class="user-info">
              <div class="user-name">{{ row.name }}</div>
              <div class="user-email">{{ row.email }}</div>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column
        prop="department"
        label="部门"
        width="100"
        align="center"
      />
      <el-table-column prop="role" label="角色" width="90" align="center">
        <template #default="{ row }">
          <el-tag
            :type="getRoleType(row.role)"
            effect="light"
            size="small"
            round
          >
            {{ row.role }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="phone" label="手机号" width="130" align="center" />
      <el-table-column prop="status" label="状态" width="80" align="center">
        <template #default="{ row }">
          <el-tag
            :type="row.status === 1 ? 'success' : 'danger'"
            effect="plain"
            size="small"
          >
            {{ row.status === 1 ? "正常" : "禁用" }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column
        prop="createTime"
        label="创建日期"
        width="120"
        align="center"
      />
    </el-table>
    <!-- 分页栏 -->
    <div class="pagination-bar">
      <div class="selection-info">
        已选 <span class="num">{{ currentSelection.length }}</span> 条 / 共
        {{ total }} 条
      </div>
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="sizes, prev, pager, next, jumper"
        background
        @size-change="handleSizeChange"
        @current-change="handlePageChange"
      />
    </div>
    <!-- 底部按钮 -->
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose" size="large">取 消</el-button>
        <el-button type="primary" @click="handleConfirm" size="large">
          <el-icon><Check /></el-icon>&nbsp;&nbsp;确认选择（{{
            currentSelection.length
          }}）
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, nextTick, watch } from "vue";
import { Search, Refresh, Check } from "@element-plus/icons-vue";

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  // 全部数据
  data: {
    type: Array,
    default: () => [],
  },
  // 默认选中的数据
  defaultSelected: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(["update:modelValue", "confirm"]);

// ========== 弹窗内部状态 ==========
const tableRef = ref();
const tableData = ref([]);
const loading = ref(false);
const currentPage = ref(1);
const pageSize = ref(10);
const total = ref(0);

// 处理 v-model 更新
const handleUpdateVisible = (val) => {
  emit("update:modelValue", val);
};

// 搜索条件
const searchName = ref("");
const searchDept = ref("");
const departmentOptions = [
  "研发部",
  "市场部",
  "销售部",
  "人事部",
  "财务部",
  "运营部",
];

// 弹窗内当前选中数据（reserve-selection 自动跨页保留）
const currentSelection = ref([]);
// 跟踪所有选中的 ID（跨页保留）
const selectedIds = ref(new Set());

// ========== 过滤后的数据 ==========
const filteredData = computed(() => {
  return props.data.filter((item) => {
    const matchName = !searchName.value || item.name.includes(searchName.value);
    const matchDept = !searchDept.value || item.department === searchDept.value;
    return matchName && matchDept;
  });
});

// ========== 监听弹窗打开 ==========
watch(
  () => props.modelValue,
  (val) => {
    console.log("弹窗打开，加载数据", val);
    if (val) {
      currentPage.value = 1;
      searchName.value = "";
      searchDept.value = "";
      currentSelection.value = [...props.defaultSelected];
      // 初始化 selectedIds
      selectedIds.value = new Set(props.defaultSelected.map((item) => item.id));
      // 直接加载数据，不需要 clearSelection
      loadData();
    }
  },
  { immediate: true, deep: true },
);

// ========== 加载分页数据 ==========
const loadData = () => {
  loading.value = true;
  // 模拟异步请求
  setTimeout(() => {
    const start = (currentPage.value - 1) * pageSize.value;
    const end = start + pageSize.value;
    tableData.value = filteredData.value.slice(start, end);
    total.value = filteredData.value.length;
    loading.value = false;
    // 数据渲染后设置默认选中
    nextTick(() => {
      setDefaultSelection();
    });
  }, 350);
};

// ========== 设置默认选中（核心）==========
const setDefaultSelection = () => {
  if (!tableRef.value) return;
  console.log("setDefaultSelection called", selectedIds.value);
  // 遍历当前页数据，如果应该在选中列表中，则勾选
  let selectedIdList = [...selectedIds.value]
  tableData.value.map((row) => {
    console.log("Selecting row:", row);
    if (selectedIdList.includes(row.id)) {
      // 使用 toggleRowSelection(row, true) 来选中
      // 如果已经选中，不会重复选中
      tableRef.value.toggleRowSelection(row, true);
    }
  });
};

// ========== 选中变化事件 ==========
const handleSelectionChange = (selection) => {
  // 获取当前页所有行的 ID
  const currentPageIds = tableData.value.map((item) => item.id);

  // 从 selectedIds 中移除当前页所有行的 ID（这些行可能已被取消选中）
  currentPageIds.forEach((id) => selectedIds.value.delete(id));

  // 添加当前选中的行的 ID
  selection.forEach((item) => selectedIds.value.add(item.id));

  // 从 filteredData 中获取所有选中的完整数据
  currentSelection.value = props.data.filter((item) =>
    selectedIds.value.has(item.id),
  );
};

// ========== 分页事件 ==========
const handlePageChange = () => {
  loadData();
};

const handleSizeChange = () => {
  currentPage.value = 1;
  loadData();
};

// ========== 搜索 ==========
const handleSearch = () => {
  currentPage.value = 1;
  loadData();
};

const handleResetSearch = () => {
  searchName.value = "";
  searchDept.value = "";
  currentPage.value = 1;
  loadData();
};

// ========== 确认选择 ==========
const handleConfirm = () => {
  emit("confirm", [...currentSelection.value]);
  handleClose();
};

// ========== 关闭弹窗 ==========
const handleClose = () => {
  console.log("close dialog");
  nextTick(() => {
    tableRef.value && tableRef.value.clearSelection();
  });
  emit("update:modelValue", false);
};

// ========== 工具函数 ==========
const gradients = [
  "linear-gradient(135deg, #667eea, #764ba2)",
  "linear-gradient(135deg, #4facfe, #00f2fe)",
  "linear-gradient(135deg, #43e97b, #38f9d7)",
  "linear-gradient(135deg, #fa709a, #fee140)",
  "linear-gradient(135deg, #f093fb, #f5576c)",
  "linear-gradient(135deg, #ff8a80, #ff5252)",
];

const getAvatarGradient = (id) => gradients[id % gradients.length];

const getRoleType = (role) => {
  const map = { 管理员: "danger", 编辑: "warning", 访客: "info" };
  return map[role] || "info";
};
</script>

<style scoped>
/* ===== 弹窗定制 ===== */
.select-dialog {
  border-radius: var(--radius-lg) !important;
  overflow: hidden;
}

:deep(.el-dialog) {
  border-radius: 16px !important;
}

.dialog-header-bar h2 {
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 4px;
}

.dialog-header-bar p {
  font-size: 13px;
  opacity: 0.85;
}

:deep(.el-dialog__headerbtn) {
  top: 24px;
  right: 24px;
}

:deep(.el-dialog__headerbtn .el-dialog__close) {
  color: #fff;
  font-size: 18px;
}

.search-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 18px;
  align-items: center;
  flex-wrap: wrap;
}

.search-bar .el-input,
.search-bar .el-select {
  width: 200px;
}

/* 表格美化 */
.data-table {
  border-radius: var(--radius-sm);
  overflow: hidden;
}

:deep(.data-table .el-table__header th) {
  background: #f8f9fc !important;
  color: #606266;
  font-weight: 600;
}

:deep(.data-table .el-table__row:hover > td) {
  background: #f5f7ff !important;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  flex-shrink: 0;
}

.user-info .user-name {
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}

.user-info .user-email {
  font-size: 12px;
  color: #909399;
}

/* 分页栏 */
.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 18px;
  padding-top: 18px;
  border-top: 1px solid #ebeef5;
}

.selection-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #606266;
}

.selection-info .num {
  color: #667eea;
  font-weight: 700;
  font-size: 18px;
}

/* 弹窗底部 */
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* 响应式 */
@media (max-width: 768px) {
  .search-bar .el-input,
  .search-bar .el-select {
    width: 100%;
  }
}
</style>

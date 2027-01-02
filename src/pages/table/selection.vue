<template>
	<div class="table-page">
		<QueryFilter :model="filterForm" @search="handleSearch" @reset="handleReset">
			<el-form-item label="关键词">
				<el-input v-model="filterForm.keyword" placeholder="用户名 / 邮箱" clearable />
			</el-form-item>
			<el-form-item label="角色">
				<el-select v-model="filterForm.role" placeholder="全部角色" clearable :value-on-clear="''">
					<el-option label="管理员" value="管理员" />
					<el-option label="运营" value="运营" />
					<el-option label="开发" value="开发" />
					<el-option label="访客" value="访客" />
				</el-select>
			</el-form-item>
			<template #collapsible>
				<el-form-item label="状态">
					<el-select
						v-model="filterForm.status"
						placeholder="全部状态"
						clearable
						:value-on-clear="''"
					>
						<el-option label="启用" value="启用" />
						<el-option label="停用" value="停用" />
					</el-select>
				</el-form-item>
			</template>
		</QueryFilter>

		<div class="table-card">
			<div class="selection-toolbar">
				<span class="selection-summary">
					已选择
					<strong class="selection-count">{{ selectedCount }}</strong>
					项
					<span v-if="selectedCount > 0" class="selection-hint">（跨页有效）</span>
				</span>
				<el-button
					type="primary"
					link
					:disabled="selectedCount === 0"
					@click="handleClearSelection"
				>
					清空选择
				</el-button>
			</div>

			<el-table
				ref="tableRef"
				:data="tableData"
				border
				stripe
				row-key="id"
				class="user-table"
				@select="handleSelect"
				@select-all="handleSelectAll"
			>
				<!-- row-key 配合 reserve-selection 识别跨页记录，页面另用 selectedIds 保存全量选中项 -->
				<el-table-column type="selection" width="50" :reserve-selection="true" />
				<el-table-column prop="id" label="序号" width="80" align="center" />
				<el-table-column prop="name" label="用户名" min-width="140" />
				<el-table-column prop="email" label="邮箱" min-width="200" show-overflow-tooltip />
				<el-table-column prop="role" label="角色" width="100" />
				<el-table-column label="状态" width="90" align="center">
					<template #default="{ row }">
						<el-tag :type="(row as TableUser).status === '启用' ? 'success' : 'info'">
							{{ (row as TableUser).status }}
						</el-tag>
					</template>
				</el-table-column>
				<el-table-column prop="updatedAt" label="更新时间" width="180" />
			</el-table>

			<ElPaginationPro
				v-model:current-page="pagination.currentPage"
				v-model:page-size="pagination.pageSize"
				:total="filteredList.length"
				:with-top-spacing="false"
			/>
		</div>
	</div>
</template>

<script setup lang="ts">
import type { TableInstance } from "element-plus";
import { tableUserList, type TableUser, type UserRole, type UserStatus } from "./_data";

definePage({
	name: "TableSelection",
	meta: {
		title: "多选表格",
		layout: "admin",
		auth: ["required"],
		icon: "ri/table-line",
		keepAlive: true
	}
});

defineOptions({ name: "TableSelection" });

interface FilterForm {
	keyword: string;
	role: UserRole | "";
	status: UserStatus | "";
}

const filterForm = reactive<FilterForm>({
	keyword: "",
	role: "",
	status: ""
});

// 表单值只在查询时同步到已生效条件，避免输入过程直接影响表格数据
const appliedFilter = reactive<FilterForm>({
	keyword: "",
	role: "",
	status: ""
});

// 页码和每页条数由 ElPaginationPro 双向更新
const pagination = reactive({
	currentPage: 1,
	pageSize: 15
});

// 通过表格实例同步当前页勾选状态，并在清空时同步内部跨页选择
const tableRef = useTemplateRef<TableInstance>("tableRef");

// 使用稳定 id 保存全量跨页选择，不受分页和筛选后的数组索引变化影响
const selectedIds = ref<Set<number>>(new Set());
// 数量包含被筛选隐藏的记录，用于提示、跨页文案和清空按钮禁用状态
const selectedCount = computed(() => selectedIds.value.size);

const filteredList = computed(() => {
	const keyword = appliedFilter.keyword.toLowerCase();

	return tableUserList.filter((item) => {
		// 用户名和邮箱支持忽略大小写的关键词匹配，角色和状态再组合过滤
		const matchKeyword =
			!keyword ||
			item.name.toLowerCase().includes(keyword) ||
			item.email.toLowerCase().includes(keyword);
		const matchRole = !appliedFilter.role || item.role === appliedFilter.role;
		const matchStatus = !appliedFilter.status || item.status === appliedFilter.status;

		return matchKeyword && matchRole && matchStatus;
	});
});

const tableData = computed(() => {
	// 客户端分页只截取当前页对应的数据区间
	const start = (pagination.currentPage - 1) * pagination.pageSize;
	return filteredList.value.slice(start, start + pagination.pageSize);
});

function handleSearch() {
	// 关键词首尾空格只在查询时清理，不改变表单其他输入状态
	appliedFilter.keyword = filterForm.keyword.trim();
	appliedFilter.role = filterForm.role;
	appliedFilter.status = filterForm.status;
	// 新条件下从第一页开始展示
	pagination.currentPage = 1;
}

function handleReset() {
	// 表单值、已生效条件和页码必须同步恢复，已选择记录不受影响
	Object.assign(filterForm, { keyword: "", role: "", status: "" });
	Object.assign(appliedFilter, { keyword: "", role: "", status: "" });
	pagination.currentPage = 1;
}

function handleSelect(rows: TableUser[], row: TableUser) {
	const nextIds = new Set(selectedIds.value);
	// rows 包含 row 表示本次操作为选中，否则表示取消当前行
	if (rows.some((item) => item.id === row.id)) {
		nextIds.add(row.id);
	} else {
		nextIds.delete(row.id);
	}
	selectedIds.value = nextIds;
}

function handleSelectAll(rows: TableUser[]) {
	const nextIds = new Set(selectedIds.value);
	const ids = tableData.value.map((item) => item.id);
	const selectedIdSet = new Set(rows.map((item) => item.id));
	// reserve-selection 下 rows 包含其他页面的选中项，不能按 rows.length 判断
	const isCurrentPageSelected = ids.length > 0 && ids.every((id) => selectedIdSet.has(id));

	// 表头全选只处理当前页；其他页面的选中记录继续保留
	if (isCurrentPageSelected) {
		ids.forEach((id) => nextIds.add(id));
	} else {
		ids.forEach((id) => nextIds.delete(id));
	}
	selectedIds.value = nextIds;
}

watch(tableData, async (rows) => {
	await nextTick();
	// 切换分页或筛选后按稳定 id 同步当前页勾选态，其他页面已选项继续保留
	rows.forEach((row) => {
		tableRef.value?.toggleRowSelection(row, selectedIds.value.has(row.id));
	});
});

function handleClearSelection() {
	// 页面状态和表格内部状态必须同时清空，避免翻页后旧选择重新出现
	selectedIds.value = new Set();
	tableRef.value?.clearSelection();
}
</script>

<style lang="scss" scoped>
.table-card {
	display: flex;
	flex-direction: column;
	gap: 16px;
	min-width: 0;
	padding: 16px;
	background-color: var(--el-bg-color);
	border: 1px solid var(--el-border-color-lighter);
	border-radius: 8px;
}

.selection-toolbar {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 8px 12px;
	padding: 8px 12px;
	font-size: 13px;
	color: var(--el-text-color-regular);
	background-color: var(--el-fill-color-light);
	border-radius: 4px;
}

.selection-count {
	margin: 0 2px;
	color: var(--el-color-primary);
	font-weight: 600;
}

.selection-hint {
	color: var(--el-text-color-secondary);
}

.user-table {
	width: 100%;
	max-width: 100%;
}
</style>

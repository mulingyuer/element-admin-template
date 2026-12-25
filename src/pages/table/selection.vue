<template>
	<div class="table-page">
		<div class="table-card">
			<el-form :model="filterForm" inline class="filter-form" @submit.prevent="handleSearch">
				<el-form-item label="关键词" class="filter-item">
					<el-input
						v-model="filterForm.keyword"
						class="filter-keyword"
						placeholder="用户名 / 邮箱"
						clearable
					/>
				</el-form-item>
				<el-form-item label="角色" class="filter-item">
					<el-select
						v-model="filterForm.role"
						class="filter-select"
						placeholder="全部角色"
						clearable
						:value-on-clear="''"
					>
						<el-option v-for="role in roleOptions" :key="role" :label="role" :value="role" />
					</el-select>
				</el-form-item>
				<el-form-item label="状态" class="filter-item">
					<el-select
						v-model="filterForm.status"
						class="filter-select"
						placeholder="全部状态"
						clearable
						:value-on-clear="''"
					>
						<el-option
							v-for="status in statusOptions"
							:key="status"
							:label="status"
							:value="status"
						/>
					</el-select>
				</el-form-item>
				<el-form-item class="filter-item filter-actions">
					<el-button @click="handleReset">重置</el-button>
					<el-button type="primary" native-type="submit">查询</el-button>
				</el-form-item>
			</el-form>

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
				:total="total"
				:default-page-size="15"
				align="right"
			/>
		</div>
	</div>
</template>

<script setup lang="ts">
import type { TableInstance } from "element-plus";
import {
	roleOptions,
	statusOptions,
	tableUserList,
	type TableUser,
	type UserRole,
	type UserStatus
} from "./data";

definePage({
	name: "TableSelection",
	meta: {
		title: "多选表格",
		layout: "admin",
		auth: ["required"],
		icon: "ri/table-line"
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

// 查询按钮提交后才更新此状态，避免输入过程直接影响表格数据
const appliedFilter = reactive<FilterForm>({
	keyword: "",
	role: "",
	status: ""
});

const pagination = reactive({
	currentPage: 1,
	pageSize: 15
});

const tableRef = useTemplateRef<TableInstance>("tableRef");

// 使用稳定 id 保存跨页选中记录，避免分页或筛选后数组索引变化导致选中错位
const selectedIds = ref<Set<number>>(new Set());
const selectedCount = computed(() => selectedIds.value.size);

const filteredList = computed(() => {
	const keyword = appliedFilter.keyword.toLowerCase();

	return tableUserList.filter((item) => {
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

const total = computed(() => filteredList.value.length);

watch(total, (value) => {
	// 筛选结果减少时修正超出总页数的页码，避免停留在空白页
	const maxPage = Math.max(1, Math.ceil(value / pagination.pageSize));
	if (pagination.currentPage > maxPage) {
		pagination.currentPage = maxPage;
	}
});

function handleSearch() {
	// 关键词首尾空格只在查询时清理，不改变表单其他输入状态
	appliedFilter.keyword = filterForm.keyword.trim();
	appliedFilter.role = filterForm.role;
	appliedFilter.status = filterForm.status;
	pagination.currentPage = 1;
}

function handleReset() {
	// 表单值、已生效条件和页码必须同步恢复
	Object.assign(filterForm, { keyword: "", role: "", status: "" });
	Object.assign(appliedFilter, { keyword: "", role: "", status: "" });
	pagination.currentPage = 1;
}

function handleSelect(rows: TableUser[], row: TableUser) {
	const nextIds = new Set(selectedIds.value);
	// rows 是当前选中集合，包含 row 表示本次操作为选中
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
	// reserve-selection 下 rows 包含其他页面的选中项，不能按 rows.length 判断当前页操作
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
	// 切换分页或筛选后按稳定 id 同步当前页勾选态，reserve-selection 保留其他页面已选项
	rows.forEach((row) => {
		tableRef.value?.toggleRowSelection(row, selectedIds.value.has(row.id));
	});
});

function handleClearSelection() {
	selectedIds.value = new Set();
	tableRef.value?.clearSelection();
}
</script>

<style lang="scss" scoped>
.table-card {
	display: flex;
	flex-direction: column;
	min-width: 0;
	padding: 16px;
	background-color: var(--el-bg-color);
	border: 1px solid var(--el-border-color-lighter);
	border-radius: 8px;
}

.filter-form {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 12px 16px;
	padding-bottom: 16px;
	border-bottom: 1px solid var(--el-border-color-lighter);
}

.filter-form :deep(.el-form-item) {
	margin-right: 0;
	margin-bottom: 0;
}

.filter-keyword {
	width: 220px;
}

.filter-select {
	width: 140px;
}

.filter-actions {
	margin-left: auto;
}

.selection-toolbar {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 8px 12px;
	margin-top: 12px;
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
	margin-top: 16px;
}

@media (max-width: 640px) {
	.table-card {
		padding: 12px;
	}

	.filter-form {
		flex-direction: column;
		align-items: stretch;
		gap: 12px;
	}

	.filter-form :deep(.el-form-item) {
		width: 100%;
	}

	.filter-keyword,
	.filter-select {
		flex: 1;
		width: auto;
		min-width: 0;
	}

	.filter-actions {
		margin-left: 0;
	}

	.filter-actions :deep(.el-form-item__content) {
		justify-content: flex-end;
	}
}
</style>

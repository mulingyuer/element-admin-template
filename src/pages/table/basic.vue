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
			<el-table :data="tableData" border stripe row-key="id" class="user-table">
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
			/>
		</div>
	</div>
</template>

<script setup lang="ts">
import { tableUserList, type TableUser, type UserRole, type UserStatus } from "./_data";

definePage({
	name: "TableBasic",
	meta: {
		title: "基础表格",
		layout: "admin",
		auth: ["required"],
		icon: "ri/table-line",
		keepAlive: true
	}
});

defineOptions({ name: "TableBasic" });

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

.user-table {
	width: 100%;
	max-width: 100%;
}
</style>

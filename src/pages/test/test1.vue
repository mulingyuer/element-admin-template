<!--
 * @Author: mulingyuer
 * @Date: 2026-04-12 11:23:36
 * @LastEditTime: 2026-12-21 16:26:44
 * @LastEditors: mulingyuer
 * @Description: 测试页面，演示全局分页组件
 * @FilePath: \element-admin-template\src\pages\test\test1.vue
 * 怎么可能会有bug！！！
-->
<template>
	<div class="test1-page">
		<el-table :data="tableData" border stripe>
			<el-table-column prop="id" label="序号" width="70" align="center" />
			<el-table-column prop="name" label="姓名" width="110" />
			<el-table-column prop="email" label="邮箱" min-width="180" />
			<el-table-column prop="role" label="角色" width="90" />
			<el-table-column prop="status" label="状态" width="90" align="center">
				<template #default="{ row }">
					<el-tag :type="row.status === '启用' ? 'success' : 'info'" size="small">
						{{ row.status }}
					</el-tag>
				</template>
			</el-table-column>
		</el-table>

		<ElPaginationPro
			v-model:current-page="pagination.currentPage"
			v-model:page-size="pagination.pageSize"
			:total="pagination.total"
			align="right"
			:with-top-spacing="true"
			@current-change="handleCurrentChange"
			@size-change="handleSizeChange"
		/>
		<p class="test1-pagination-event" aria-live="polite">{{ paginationEvent }}</p>
	</div>
</template>

<script setup lang="ts">
definePage({
	name: "Test1",
	meta: {
		layout: "admin",
		auth: ["required"],
		title: "测试页面1",
		icon: "ri/flask-line",
		keepAlive: true
	}
});

interface TableRow {
	id: number;
	name: string;
	email: string;
	role: string;
	status: "启用" | "停用";
}

const roles = ["管理员", "运营", "开发", "访客"];
const allTableData: TableRow[] = Array.from({ length: 95 }, (_, index) => ({
	id: index + 1,
	name: `测试用户 ${index + 1}`,
	email: `user${index + 1}@example.com`,
	role: roles[index % roles.length] ?? "管理员",
	status: index % 4 === 0 ? "停用" : "启用"
}));

const pagination = reactive({
	total: allTableData.length,
	currentPage: 1,
	pageSize: 15
});

const paginationEvent = ref("暂无分页事件");
const eventCounts = reactive({
	currentChange: 0,
	sizeChange: 0
});

const tableData = computed(() => {
	const start = (pagination.currentPage - 1) * pagination.pageSize;
	return allTableData.slice(start, start + pagination.pageSize);
});

function handleCurrentChange(page: number) {
	eventCounts.currentChange += 1;
	paginationEvent.value = `current-change（第 ${eventCounts.currentChange} 次）：currentPage=${pagination.currentPage}，pageSize=${pagination.pageSize}（参数：${page}）`;
}

function handleSizeChange(size: number) {
	eventCounts.sizeChange += 1;
	paginationEvent.value = `size-change（第 ${eventCounts.sizeChange} 次）：currentPage=${pagination.currentPage}，pageSize=${pagination.pageSize}（参数：${size}）`;
}
</script>

<style lang="scss" scoped>
.test1-page {
	padding: 16px;
	background-color: var(--el-bg-color);
	border-radius: 8px;
}
.test1-pagination-event {
	margin: 8px 0 0;
	font-size: 13px;
	color: var(--el-text-color-secondary);
}
</style>

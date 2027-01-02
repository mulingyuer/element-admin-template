<!--
 * @Author: mulingyuer
 * @Date: 2026-12-21 16:09:17
 * @LastEditTime: 2026-12-21 17:08:20
 * @LastEditors: mulingyuer
 * @Description: 基于 ElPagination 封装的全局分页组件
 * @FilePath: \element-admin-template\src\components\base\ElPaginationPro.vue
 * 怎么可能会有bug！！！
-->
<template>
	<div class="el-pagination-pro" :class="[`align-${align}`, { 'top-spacing': withTopSpacing }]">
		<el-pagination
			:current-page="currentPage"
			:page-size="pageSize"
			:total="total"
			:page-sizes="pageSizes"
			:layout="layout"
			:background="background"
			@current-change="handleCurrentChange"
			@size-change="handleSizeChange"
		/>
	</div>
</template>

<script setup lang="ts">
export interface ElPaginationProProps {
	/** 总记录数，必须大于等于 0 */
	total: number;
	/** 默认每页条数，也是分页选项的倍率基数 */
	defaultPageSize?: number;
	/** ElPagination 展示内容及排列顺序 */
	layout?: string;
	/** 是否显示分页器背景 */
	background?: boolean;
	/** 分页器整体对齐方式 */
	align?: "left" | "center" | "right";
	/** 是否应用内置的响应式顶部间距 */
	withTopSpacing?: boolean;
}
export interface ElPaginationProEmits {
	/** 当前页码变化事件 */
	"current-change": [currentPage: number];
	/** 每页条数变化事件 */
	"size-change": [pageSize: number];
}

/** 分页状态由页面通过 v-model 持有，组件只提供稳定的默认配置 */
const props = withDefaults(defineProps<ElPaginationProProps>(), {
	defaultPageSize: 15,
	layout: "prev, pager, next, sizes",
	background: true,
	align: "right",
	withTopSpacing: true
});
const emit = defineEmits<ElPaginationProEmits>();

/** 当前页码，由页面通过 v-model:current-page 双向同步 */
const currentPage = defineModel<number>("currentPage", { required: true });
/** 当前每页条数，由页面通过 v-model:page-size 双向同步 */
const pageSize = defineModel<number>("pageSize", { required: true });

/**
 * 分页选项只依赖稳定的 defaultPageSize。
 * 交互产生的 pageSize 变化不应导致选项发生漂移。
 */
const pageSizes = computed(() =>
	Array.from({ length: 5 }, (_, index) => props.defaultPageSize * (index + 1))
);

/** 同步页码变化后通知页面，不修改其他分页状态 */
function handleCurrentChange(page: number) {
	currentPage.value = page;
	emit("current-change", page);
}

/** 先同步每页条数并将页码重置为 1，再通知页面刷新数据 */
function handleSizeChange(size: number) {
	pageSize.value = size;
	currentPage.value = 1;
	emit("size-change", size);
}
</script>

<style lang="scss" scoped>
.el-pagination-pro {
	display: flex;
	justify-content: var(--el-pagination-pro-justify);
	width: 100%;
	max-width: 100%;
	min-width: 0;
}

.align-left {
	--el-pagination-pro-justify: flex-start;
}

.align-center {
	--el-pagination-pro-justify: center;
}

.align-right {
	--el-pagination-pro-justify: flex-end;
}

.top-spacing {
	margin-top: 16px;
}

.el-pagination-pro :deep(.el-pagination) {
	justify-content: var(--el-pagination-pro-justify);
	max-width: 100%;
	min-width: 0;
	flex-wrap: wrap;
	gap: 8px;
}

/* 统一移除 Element Plus 的外边距，改用 gap 控制间距，避免换行后行首缩进、行尾错位 */
.el-pagination-pro :deep(.el-pagination > *),
.el-pagination-pro :deep(.el-pagination.is-background > *) {
	margin-left: 0;
	margin-right: 0;
}

/* 让上一页、页码、下一页处于同一换行流，宽度不足时再一起换行 */
.el-pagination-pro :deep(.el-pagination .el-pager) {
	display: contents;
}

.el-pagination-pro :deep(.el-pagination .el-pager li) {
	margin-left: 0;
	margin-right: 0;
}

.el-pagination-pro :deep(.el-pagination__sizes .el-select) {
	width: 100px;
}

@media (max-width: 640px) {
	.top-spacing {
		margin-top: 12px;
	}
}
</style>

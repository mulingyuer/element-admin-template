<template>
	<el-card class="query-filter" shadow="never">
		<el-form :model="model" class="query-filter__form" @submit.prevent="emit('search')">
			<div class="query-filter__grid">
				<slot />

				<!-- 隐藏时保留表单控件实例及其输入值 -->
				<div v-show="!collapsed" class="query-filter__collapsible">
					<slot name="collapsible" />
				</div>

				<el-form-item class="query-filter__actions">
					<slot name="actions">
						<el-button @click="emit('reset')">{{ resetText }}</el-button>
						<el-button type="primary" native-type="submit" :loading="loading">
							{{ searchText }}
						</el-button>
					</slot>
					<el-button
						v-if="$slots.collapsible"
						type="primary"
						link
						class="query-filter__collapse"
						:aria-expanded="!collapsed"
						@click="collapsed = !collapsed"
					>
						{{ collapsed ? "展开" : "收起" }}
						<el-icon class="el-icon--right">
							<i-ri-arrow-down-s-line v-if="collapsed" />
							<i-ri-arrow-up-s-line v-else />
						</el-icon>
					</el-button>
				</el-form-item>
			</div>
		</el-form>
	</el-card>
</template>

<script setup lang="ts">
export interface QueryFilterProps {
	/** 页面持有的表单对象，仅传递给 el-form，不在子组件内修改 */
	model: object;
	/** 查询按钮文字 */
	searchText?: string;
	/** 重置按钮文字 */
	resetText?: string;
	/** 查询按钮加载状态 */
	loading?: boolean;
}

export interface QueryFilterEmits {
	/** 表单提交时通知页面应用筛选条件 */
	search: [];
	/** 点击重置时通知页面恢复初始筛选条件 */
	reset: [];
}

withDefaults(defineProps<QueryFilterProps>(), {
	searchText: "查询",
	resetText: "重置",
	loading: false
});

const emit = defineEmits<QueryFilterEmits>();

// 折叠状态仅在当前查询表单实例内维护
const collapsed = ref(true);
</script>

<style lang="scss" scoped>
.query-filter {
	--el-card-padding: 16px;
	--el-card-border-radius: 6px;
	margin-bottom: 10px;
}

.query-filter__grid {
	display: grid;
	grid-template-columns: minmax(0, 1fr);
	gap: 16px 20px;

	@media (min-width: 768px) {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	@media (min-width: 1200px) {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
}

.query-filter__collapsible {
	display: contents;
}

.query-filter__collapse {
	white-space: nowrap;
}

.query-filter__grid :deep(.el-form-item) {
	min-width: 0;
	margin-right: 0;
	margin-bottom: 0;
}

.query-filter__grid :deep(.el-form-item__content),
.query-filter__grid :deep(.el-input),
.query-filter__grid :deep(.el-select) {
	width: 100%;
	min-width: 0;
}

.query-filter__actions {
	grid-column: -2 / -1;
}

.query-filter__actions :deep(.el-form-item__content) {
	justify-content: flex-end;
}
</style>

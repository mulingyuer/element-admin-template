<!--
 * @Author: mulingyuer
 * @Date: 2024-09-30 11:41:22
 * @LastEditTime: 2026-12-28 14:32:37
 * @LastEditors: mulingyuer
 * @Description: nav tab 工具栏
 * @FilePath: \element-admin-template\src\components\layout\admin\nav-tab\NavTabTools.vue
 * 怎么可能会有bug！！！
-->
<template>
	<div class="nav-tab-tools">
		<div class="nav-tab-tools-refresh" @click="onRefresh">
			<el-icon class="nav-tab-tools-refresh-icon" :class="{ 'animate-spin': loading }" size="18">
				<i-ri-refresh-line />
			</el-icon>
		</div>
		<el-dropdown class="nav-tab-tools-more-dropdown" trigger="click" @command="onCommand">
			<div class="nav-tab-tools-more">
				<el-icon size="18">
					<i-ri-more-line />
				</el-icon>
			</div>
			<template #dropdown>
				<el-dropdown-menu>
					<el-dropdown-item
						v-for="item in navTabToolsList"
						:key="item.key"
						:command="item.key"
						:disabled="item.disabled"
					>
						<el-icon size="16">
							<component :is="item.icon" />
						</el-icon>
						{{ item.label }}
					</el-dropdown-item>
				</el-dropdown-menu>
			</template>
		</el-dropdown>
	</div>
</template>

<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useNavTabStore } from "@/stores";
import { getNavTabTools, navTabCommand, refreshNavTab } from "./helpers";

const route = useRoute();
const navTabStore = useNavTabStore();
const { navTabList } = storeToRefs(navTabStore);

// 工具栏始终针对当前路由计算；订阅标签列表后，列表变化会自动更新禁用状态。
const navTabToolsList = computed(() =>
	getNavTabTools(navTabList.value, route.fullPath, route.fullPath)
);

/** 防止刷新期间重复创建页面实例 */
const loading = ref(false);
async function onRefresh() {
	if (loading.value) return;
	loading.value = true;

	try {
		// 异步期间捕获目标，避免当前路由变化后清理错误页面。
		const targetFullPath = route.fullPath;
		await refreshNavTab(targetFullPath);
	} finally {
		// loading 只表达本次刷新过程，不再依赖固定的 setTimeout。
		loading.value = false;
	}
}

/** 指令触发 */
async function onCommand(command: string) {
	await navTabCommand(command, route.fullPath);
}
</script>

<style lang="scss" scoped>
.nav-tab-tools {
	display: flex;
	height: 100%;
}
.nav-tab-tools-refresh,
.nav-tab-tools-more {
	width: 40px;
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
	border-left: 1px solid var(--el-border-color-light);
	color: var(--el-text-color-regular);
	cursor: pointer;
	&:hover {
		background-color: var(--el-fill-color-light);
	}
}
.nav-tab-tools-more-dropdown {
	height: 100%;
}
.nav-tab-tools-refresh-icon.animate-spin {
	animation: spin 1s linear infinite;
}
</style>

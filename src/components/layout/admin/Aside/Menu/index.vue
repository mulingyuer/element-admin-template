<!--
 * @Author: mulingyuer
 * @Date: 2024-09-27 16:40:03
 * @LastEditTime: 2026-12-20 18:23:22
 * @LastEditors: mulingyuer
 * @Description: 菜单
 * @FilePath: \element-admin-template\src\layouts\components\admin\Aside\Menu\index.vue
 * 怎么可能会有bug！！！
-->
<template>
	<el-scrollbar>
		<el-menu
			:default-active="activeMenu"
			class="admin-menu"
			:collapse="appStore.isCollapse"
			popper-effect="dark"
			:unique-opened="false"
			:collapse-transition="false"
			@select="onMenuSelect"
		>
			<MenuItem v-for="item in menus" :key="item.path" :menu="item" />
		</el-menu>
	</el-scrollbar>
</template>

<script setup lang="ts">
import MenuItem from "./MenuItem.vue";
import menus from "@/layouts/components/admin/Aside/Menu/menus.ts";
import { useAppStore } from "@/stores";

const router = useRouter();
const appStore = useAppStore();

/** 当前选择的菜单 */
const activeMenu = computed(() => router.currentRoute.value.path);

/** 菜单选择 */
function onMenuSelect(path: string) {
	const isExternalLink = path.startsWith("http://") || path.startsWith("https://");

	if (isExternalLink) {
		window.open(path, "_blank", "noopener,noreferrer");
		return;
	}

	router.push(path);
}
</script>

<style lang="scss" scoped>
.admin-menu {
	width: 100%;
	border-width: 0;
	@include no-select();
}
</style>

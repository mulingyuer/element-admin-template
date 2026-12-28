<!--
 * @Author: mulingyuer
 * @Date: 2024-09-29 17:00:46
 * @LastEditTime: 2026-12-28 14:28:33
 * @LastEditors: mulingyuer
 * @Description: main
 * @FilePath: \element-admin-template\src\layouts\components\admin\Main\index.vue
 * 怎么可能会有bug！！！
-->
<template>
	<el-main class="admin-main" :class="[mainClass]">
		<div class="admin-main-content">
			<router-view>
				<template #default="{ Component, route }">
					<!-- 包装组件定义按 fullPath 复用，页面 VNode 始终来自当前 RouterView。 -->
					<el-backtop title="回到顶部" />
					<transition :name="appStore.routeAnimate" mode="out-in" appear>
						<keep-alive :include="appStore.keepAliveList">
							<component
								v-if="Component && appStore.reloadFlag"
								:is="getComponentWrapper(route.fullPath)"
								:component="Component"
								:key="route.fullPath"
							/>
						</keep-alive>
					</transition>
				</template>
			</router-view>
		</div>
	</el-main>
</template>

<script setup lang="ts">
import { useAppStore } from "@/stores";
import { getComponentWrapper } from "./component-wrapper-cache";

const appStore = useAppStore();
const mainClass = computed(() => {
	if (appStore.isMobile) {
		// 移动端
		return appStore.isCollapse ? "is-mobile-collapse" : "is-mobile";
	} else {
		return appStore.isCollapse ? "is-collapse" : "";
	}
});
</script>

<style lang="scss" scoped>
.admin-main {
	padding: 0;
	padding-top: calc($header-height + $nav-tab-height);
	padding-left: $aside-width;
	transition: padding 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	&.is-mobile-collapse,
	&.is-mobile {
		padding-left: $aside-mobile-width;
	}
	&.is-collapse {
		padding-left: $aside-mini-width;
	}
}
.admin-main-content {
	padding: 12px;
	height: 100%;
	overflow: hidden;
}
</style>

<!--
 * @Author: mulingyuer
 * @Date: 2024-09-30 10:23:21
 * @LastEditTime: 2026-12-28 21:25:48
 * @LastEditors: mulingyuer
 * @Description: 导航tab
 * @FilePath: \element-admin-template\src\layouts\components\admin\NavTab\index.vue
 * 怎么可能会有bug！！！
-->
<template>
	<nav class="nav-tab" :class="[navTabClass]">
		<el-tabs v-model="activeName" @tab-change="onTabChange">
			<el-tab-pane
				v-for="item in navTabStore.navTabList"
				:key="item.fullPath"
				:label="item.title"
				:name="item.fullPath"
			>
				<template #label>
					<div class="nav-tab-label" @contextmenu.prevent="onNavTabContextmenu($event, item)">
						<el-icon v-if="item.icon" class="nav-tab-icon">
							<component :is="getIconComponent(item.icon)" />
						</el-icon>
						<span class="nav-tab-title">{{ item.title }}</span>
						<el-icon
							v-if="!item.affix"
							class="nav-tab-close"
							size="14"
							@click.prevent.stop="onCloseNavTab(item.fullPath)"
						>
							<i-ri-close-line />
						</el-icon>
					</div>
				</template>
			</el-tab-pane>
		</el-tabs>
		<NavTabTools />
		<NavTabContextmenu
			v-model:show="showNavTabContextmenu"
			:left="navTabContextmenuLeft"
			:top="navTabContextmenuTop"
			:full-path="navTabContextmenuFullPath"
		/>
	</nav>
</template>

<script setup lang="ts">
import NavTabTools from "./NavTabTools.vue";
import NavTabContextmenu from "./NavTabContextmenu.vue";
import type { TabPaneName } from "element-plus";
import { useAppStore, useNavTabStore } from "@/stores";
import { closeNavTab } from "./actions";
import { getIconComponent } from "@/utils/icon-registry";

const route = useRoute();
const router = useRouter();
const appStore = useAppStore();
const navTabStore = useNavTabStore();

const navTabClass = computed(() => {
	if (appStore.isMobile) {
		// 移动端
		return appStore.isCollapse ? "is-mobile-collapse" : "is-mobile";
	} else {
		return appStore.isCollapse ? "is-collapse" : "";
	}
});

/** 当前激活的路由 */
const activeName = computed({
	get() {
		return route.fullPath;
	},
	// HACK: 不允许写入，但是需要触发set方法，这样可以去除vue的警告
	set(_val: string) {}
});
/** 是否显示右键菜单 */
const showNavTabContextmenu = ref(false);
const navTabContextmenuLeft = ref(0);
const navTabContextmenuTop = ref(0);
const navTabContextmenuFullPath = ref("");

/** 切换tab */
function onTabChange(fullPath: TabPaneName) {
	router.push(fullPath as string);
}

/** 关闭tab */
async function onCloseNavTab(fullPath: string) {
	await closeNavTab("one", fullPath);
}

/** 右键菜单 */
function onNavTabContextmenu(event: MouseEvent, item: AdminApp.NavTabData) {
	// 先更新目标 fullPath 再展示，右键菜单自己根据 fullPath 派生菜单项。
	navTabContextmenuFullPath.value = item.fullPath;
	// 计算菜单位置
	navTabContextmenuLeft.value = event.clientX;
	navTabContextmenuTop.value = event.clientY;
	// 显示右键菜单
	showNavTabContextmenu.value = true;
}

/** 获取静态固定标签（跳过动态参数、别名、重定向，仅支持静态无参数路由） */
function getAffixRoutes() {
	const list: AdminApp.NavTabData[] = [];
	const seen = new Set<string>();

	router.getRoutes().forEach((route) => {
		if (!route.meta?.affix || route.redirect || route.aliasOf) return;
		if (route.path.includes(":")) return;

		const resolved = router.resolve({ path: route.path });
		const title = resolved.meta.title;
		if (!title || seen.has(resolved.fullPath)) return;
		seen.add(resolved.fullPath);

		list.push({
			fullPath: resolved.fullPath,
			name: route.name != null ? String(route.name) : undefined,
			title,
			icon: resolved.meta.icon,
			affix: true
		});
	});

	return list;
}

/** 初始化：固定标签每次同步最新配置并排在前面，普通标签沿用有效缓存 */
function init() {
	const affixRoutes = getAffixRoutes();
	const affixPaths = new Set(affixRoutes.map((item) => item.fullPath));
	const normalTabs = navTabStore.navTabList.filter((item) => {
		if (item.affix || affixPaths.has(item.fullPath)) return false;
		const matched = router.resolve(item.fullPath).matched;
		return matched.length > 0 && matched.every((record) => !record.redirect);
	});

	navTabStore.setNavTabList([...affixRoutes, ...normalTabs]);
}

/** 将当前路由添加到navTabList中 */
function addCurrentRoute() {
	navTabStore.addNavTab({
		fullPath: route.fullPath,
		name: route.name as string,
		title: route.meta.title,
		icon: route.meta.icon,
		affix: route.meta?.affix
	});
}

onMounted(() => {
	init();
	addCurrentRoute();
});

// 监听路由变化，添加当前路由到navTabList中
watch(
	() => route.fullPath,
	() => {
		addCurrentRoute();
	}
);
</script>

<style lang="scss" scoped>
.nav-tab {
	position: fixed;
	top: $header-height;
	left: $aside-width;
	right: 0;
	height: $nav-tab-height;
	background-color: var(--el-bg-color);
	box-shadow: 0 0 1px var(--eat-layout-border-color);
	display: flex;
	align-items: center;
	transition: left 0.3s cubic-bezier(0.4, 0, 0.2, 1);
	z-index: 3;
	@include no-select();
	&.is-mobile-collapse,
	&.is-mobile {
		left: $aside-mobile-width;
	}
	&.is-collapse {
		left: $aside-mini-width;
	}
}
.nav-tab :deep(.el-tabs) {
	width: calc(100% - 80px);
	.is-scrollable .el-tabs__item:nth-child(2) {
		margin-left: 0 !important;
	}
	.el-tabs__header {
		margin-bottom: 0;
		.el-tabs__nav-wrap::after {
			height: 0;
		}
		.el-tabs__nav-prev,
		.el-tabs__nav-next {
			line-height: 30px;
		}
		.el-tabs__active-bar {
			display: none;
		}
		.el-tabs__item:nth-child(2) {
			margin-left: 12px;
		}
		.el-tabs__item {
			border: 1px solid var(--el-border-color-light);
			height: 31px;
			padding: 0;
			margin-left: 8px;
			border-radius: 2px;
			&:hover {
				border-color: var(--el-color-primary-light-3);
			}
		}
		.is-icon-close:hover {
			background-color: var(--el-color-primary);
		}
		.is-active {
			background: var(--el-color-primary-light-8);
			border-color: var(--el-color-primary-light-3);
		}
		.is-icon-close {
			margin-left: 8px;
		}
	}
}
.nav-tab-label {
	display: flex;
	align-items: center;
	gap: 8px;
	padding-left: 12px;
	padding-right: 9px;
}
.nav-tab-close {
	border-radius: 9999px;
	&:hover {
		color: #fff;
		background-color: var(--el-color-primary);
	}
}
</style>

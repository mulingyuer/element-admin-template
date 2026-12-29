<!--
 * @Author: mulingyuer
 * @Date: 2024-09-30 16:20:24
 * @LastEditTime: 2026-12-29 15:24:34
 * @LastEditors: mulingyuer
 * @Description: nav tab 右键菜单
 * @FilePath: \element-admin-template\src\layouts\components\admin\NavTab\NavTabContextmenu.vue
 * 怎么可能会有bug！！！
-->
<template>
	<transition name="el-zoom-in-top" appear>
		<!-- 使用 v-show 保留菜单节点，避免频繁切换时重复挂载影响过渡动画 -->
		<ul v-show="show" class="nav-tab-contextmenu" :style="{ left: `${left}px`, top: `${top}px` }">
			<!-- 禁用项直接隐藏，只展示当前可执行的操作 -->
			<template v-for="item in navTabToolsList" :key="item.key">
				<li v-if="!item.disabled" class="nav-tab-contextmenu-item" @click="onclick(item)">
					{{ item.label }}
				</li>
			</template>
		</ul>
	</transition>
</template>

<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useNavTabStore } from "@/stores";
import { getNavTabTools, navTabCommand } from "./helper";
import type { NavTabToolsItem } from "./helper";

const route = useRoute();
const navTabStore = useNavTabStore();
const { navTabList } = storeToRefs(navTabStore);

const props = defineProps({
	/** 右键菜单距离视口左侧的距离（px） */
	left: {
		type: Number,
		required: true
	},
	/** 右键菜单距离视口顶部的距离（px） */
	top: {
		type: Number,
		required: true
	},
	/** 被右键标签的完整路由路径 */
	fullPath: {
		type: String,
		required: true
	}
});
/** 右键菜单显示状态，由父组件通过 v-model:show 双向同步 */
const show = defineModel("show", { type: Boolean, required: true });

// 右键菜单只按被右键的 fullPath 计算，并只展示可执行项；不影响工具栏下拉的状态。
const navTabToolsList = computed(() =>
	getNavTabTools(navTabList.value, props.fullPath, route.fullPath)
);

// 点击页面其他位置时隐藏菜单；点击菜单项冒泡到 document 后也会走到这里关闭菜单
useEventListener(document, "click", () => {
	if (!show.value) return;
	show.value = false;
});

/** 执行被右键标签对应的菜单指令 */
async function onclick(item: NavTabToolsItem) {
	await navTabCommand(item.key, props.fullPath);
}
</script>

<style lang="scss" scoped>
.nav-tab-contextmenu {
	position: fixed;
	width: 90px;
	padding: 5px;
	background-color: var(--el-bg-color-overlay);
	border-radius: 4px;
	box-shadow: var(--el-box-shadow-light);
	z-index: 2;
	list-style: none;
	font-size: 13px;
	font-weight: normal;
	color: var(--el-text-color-primary);
	white-space: nowrap;
}
.nav-tab-contextmenu-item {
	padding: 7px 12px;
	text-align: center;
	cursor: pointer;
	&:hover {
		background-color: var(--el-fill-color-light);
		color: var(--el-color-primary);
	}
}
</style>

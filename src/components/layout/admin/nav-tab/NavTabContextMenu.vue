<!--
 * @Author: mulingyuer
 * @Date: 2024-09-30 16:20:24
 * @LastEditTime: 2027-01-02 16:03:19
 * @LastEditors: mulingyuer
 * @Description: nav tab 右键菜单
 * @FilePath: \element-admin-template\src\components\layout\admin\nav-tab\NavTabContextMenu.vue
 * 怎么可能会有bug！！！
-->
<template>
	<Teleport to="body">
		<transition name="el-zoom-in-top" appear>
			<!-- 使用 v-show 保留菜单节点，避免频繁切换时重复挂载影响过渡动画 -->
			<ul ref="menuRef" v-show="show" class="nav-tab-contextmenu" :style="menuStyle">
				<!-- 禁用项直接隐藏，只展示当前可执行的操作 -->
				<template v-for="item in navTabToolsList" :key="item.key">
					<li v-if="!item.disabled" class="nav-tab-contextmenu-item" @click="onclick(item)">
						{{ item.label }}
					</li>
				</template>
			</ul>
		</transition>
	</Teleport>
</template>

<script setup lang="ts">
import type { CSSProperties } from "vue";
import { storeToRefs } from "pinia";
import { useNavTabStore } from "@/stores";
import { getNavTabTools, navTabCommand } from "./helpers";
import type { NavTabToolsItem } from "./helpers";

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

const menuRef = ref<HTMLUListElement>();
const menuLeft = ref(props.left);
const menuTop = ref(props.top);
const positionReady = ref(false);
const menuStyle = computed<CSSProperties>(() => ({
	left: `${menuLeft.value}px`,
	top: `${menuTop.value}px`,
	visibility: positionReady.value ? "visible" : "hidden"
}));

/** 根据鼠标坐标和菜单实测尺寸校准位置，避免超出视口边界 */
async function updatePosition() {
	positionReady.value = false;
	await nextTick();
	const menuEl = menuRef.value;
	if (!show.value || !menuEl) return;

	const margin = 8;
	const menuWidth = menuEl.offsetWidth;
	const menuHeight = menuEl.offsetHeight;
	const viewportWidth = document.documentElement.clientWidth;
	const viewportHeight = document.documentElement.clientHeight;
	const x = props.left;
	const y = props.top;

	const maxLeft = Math.max(margin, viewportWidth - menuWidth - margin);
	const maxTop = Math.max(margin, viewportHeight - menuHeight - margin);
	const preferredLeft = x + menuWidth + margin > viewportWidth ? x - menuWidth : x;
	const preferredTop = y + menuHeight + margin > viewportHeight ? y - menuHeight : y;

	menuLeft.value = Math.min(Math.max(preferredLeft, margin), maxLeft);
	menuTop.value = Math.min(Math.max(preferredTop, margin), maxTop);
	positionReady.value = true;
}

// 打开菜单或左/上坐标变化时重新校准，兼容菜单已显示时再次右键其他标签
watch(() => [show.value, props.left, props.top], updatePosition, { immediate: true });

// 点击页面其他位置时隐藏菜单；点击菜单项冒泡到 document 后也会走到这里关闭菜单
useEventListener(document, "click", () => {
	if (!show.value) return;
	show.value = false;
});

// 窗口尺寸变化后原锚点可能失效，直接关闭菜单
useEventListener(window, "resize", () => {
	if (!show.value) return;
	show.value = false;
});

// 点击 iframe 内容时 click 只会派发到 iframe 自己的 document，不会冒泡到父级；
// 但焦点会从父窗口移入 iframe 并触发 window 的 blur，借此关闭菜单
useEventListener(window, "blur", () => {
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
	margin: 0;
	background-color: var(--el-bg-color-overlay);
	border-radius: 4px;
	box-shadow: var(--el-box-shadow-light);
	z-index: calc(var(--el-index-popper) + 1);
	user-select: none;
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

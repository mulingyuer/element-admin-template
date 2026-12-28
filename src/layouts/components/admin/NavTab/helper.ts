/*
 * @Author: mulingyuer
 * @Date: 2024-09-30 16:21:12
 * @LastEditTime: 2026-12-28 14:28:55
 * @LastEditors: mulingyuer
 * @Description: nav tab 帮助函数
 * @FilePath: \element-admin-template\src\layouts\components\admin\NavTab\helper.ts
 * 怎么可能会有bug！！！
 */
import type { Component } from "vue";
import { useNavTabStore, useAppStore } from "@/stores";
import RiRefreshLine from "~icons/ri/refresh-line";
import RiCloseLine from "~icons/ri/close-line";
import RiArrowLeftDoubleLine from "~icons/ri/arrow-left-double-line";
import RiArrowRightDoubleLine from "~icons/ri/arrow-right-double-line";
import RiArrowLeftRightLine from "~icons/ri/arrow-left-right-line";
import RiContractLeftRightLine from "~icons/ri/contract-left-right-line";
import { removeComponentWrapper } from "../Main/component-wrapper-cache";

export interface NavTabToolsItem {
	icon: Component;
	label: string;
	key: string;
	show: boolean;
	disabled: boolean;
}

let navTabStore: ReturnType<typeof useNavTabStore>;
let appStore: ReturnType<typeof useAppStore>;

/** nav tab 工具栏列表 */
export const navTabToolsList = ref<Array<NavTabToolsItem>>([
	{
		icon: markRaw(RiRefreshLine),
		label: "刷新页面",
		key: "refresh",
		show: true,
		disabled: false
	},
	{
		icon: markRaw(RiCloseLine),
		label: "关闭当前",
		key: "closeCurrent",
		show: true,
		disabled: false
	},
	{
		icon: markRaw(RiArrowLeftDoubleLine),
		label: "关闭左侧",
		key: "closeLeft",
		show: true,
		disabled: false
	},
	{
		icon: markRaw(RiArrowRightDoubleLine),
		label: "关闭右侧",
		key: "closeRight",
		show: true,
		disabled: false
	},
	{
		icon: markRaw(RiArrowLeftRightLine),
		label: "关闭其他",
		key: "closeOther",
		show: true,
		disabled: false
	},
	{
		icon: markRaw(RiContractLeftRightLine),
		label: "关闭所有",
		key: "closeAll",
		show: true,
		disabled: false
	}
]);

/** 根据传入的fullPath和affix来更新工具栏列表禁用状态 */
export function updateNavTabToolsList(fullPath: string, affix?: boolean) {
	if (!navTabStore) navTabStore = useNavTabStore();

	// 每次先重置状态
	navTabToolsList.value.forEach((item) => {
		item.disabled = false;
	});

	// 更新菜单列表状态
	const findIndex = navTabStore.navTabList.findIndex((item) => item.fullPath === fullPath);

	// 如果当前路由固定标签，则禁用关闭
	if (affix) {
		navTabToolsList.value[1]!.disabled = true;
	}

	// 如果已经是第一个了，禁用左侧关闭
	if (findIndex === 0) {
		navTabToolsList.value[2]!.disabled = true;
	}

	// 如果已经是最后一个了，禁用右侧关闭
	if (findIndex === navTabStore.navTabList.length - 1) {
		navTabToolsList.value[3]!.disabled = true;
	}

	// 如果只有一个标签，禁用其他关闭和全部关闭
	if (navTabStore.navTabList.length < 2) {
		navTabToolsList.value[4]!.disabled = true;
		navTabToolsList.value[5]!.disabled = true;
	}
}

/** 执行标签关闭操作，并清理操作后已经移除标签的包装组件。 */
export function runNavTabAction(action: () => void) {
	// helper 可由多个组件直接调用，使用 Store 前完成懒初始化。
	if (!navTabStore) navTabStore = useNavTabStore();

	// action 可能保留固定标签，因此不能提前按点击目标直接删除缓存。
	const previousFullPaths = navTabStore.navTabList.map((item) => item.fullPath);
	action();

	const retainedFullPaths = new Set(navTabStore.navTabList.map((item) => item.fullPath));
	previousFullPaths.forEach((fullPath) => {
		if (!retainedFullPaths.has(fullPath)) removeComponentWrapper(fullPath);
	});
}

/** 指令触发 */
export function navTabCommand(command: string, fullPath: string) {
	if (!appStore) appStore = useAppStore();

	switch (command) {
		case "refresh":
			// 右键菜单刷新目标可能不是当前路由，删除传入 fullPath 对应定义。
			removeComponentWrapper(fullPath);
			appStore.setReloadFlag();
			break;
		case "closeCurrent":
			// 保持 Store 的原有关闭与路由切换规则，包装缓存只在操作后清理。
			runNavTabAction(() => navTabStore.removeNavTab(fullPath));
			break;
		case "closeLeft":
			runNavTabAction(() => navTabStore.removeLeftNavTab(fullPath));
			break;
		case "closeRight":
			runNavTabAction(() => navTabStore.removeRightNavTab(fullPath));
			break;
		case "closeOther":
			runNavTabAction(() => navTabStore.removeOtherNavTab(fullPath));
			break;
		case "closeAll":
			runNavTabAction(() => navTabStore.removeAllNavTab());
			break;
		default:
			ElMessage.warning("未知指令");
			break;
	}
}

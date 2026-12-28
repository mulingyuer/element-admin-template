/*
 * @Author: mulingyuer
 * @Date: 2024-09-30 16:21:12
 * @LastEditTime: 2026-12-28 21:25:48
 * @LastEditors: mulingyuer
 * @Description: nav tab 帮助函数
 * @FilePath: \element-admin-template\src\layouts\components\admin\NavTab\helper.ts
 * 怎么可能会有bug！！！
 */
import type { Component } from "vue";
import router from "@/router";
import { useNavTabStore, useAppStore } from "@/stores";
import RiRefreshLine from "~icons/ri/refresh-line";
import RiCloseLine from "~icons/ri/close-line";
import RiArrowLeftDoubleLine from "~icons/ri/arrow-left-double-line";
import RiArrowRightDoubleLine from "~icons/ri/arrow-right-double-line";
import RiArrowLeftRightLine from "~icons/ri/arrow-left-right-line";
import RiContractLeftRightLine from "~icons/ri/contract-left-right-line";
import { closeNavTab } from "./actions";
import { invalidatePageCaches } from "../Main/page-cache-lifecycle";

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

/** 刷新当前目标；非当前标签只失效自身缓存，不影响当前页面。 */
export async function refreshNavTab(fullPath: string) {
	if (!appStore) appStore = useAppStore();

	const isCurrent = router.currentRoute.value.fullPath === fullPath;

	// 非当前标签不会切换 reloadFlag，也不会注册缓存。
	if (!isCurrent) {
		await invalidatePageCaches([fullPath]);
		return;
	}

	appStore.setReloadFlag(false);
	try {
		await invalidatePageCaches([fullPath]);

		// 刷新过程中若用户切走，不要重新注册旧目标。
		const isStillCurrent = router.currentRoute.value.fullPath === fullPath;
		if (isStillCurrent && router.resolve(fullPath).meta.keepAlive === true) {
			appStore.addKeepAlive(fullPath);
		}
	} finally {
		// 即使缓存失效出现异常，也不要让当前内容永久隐藏。
		appStore.setReloadFlag(true);
	}
}

/** 指令触发 */
export async function navTabCommand(command: string, fullPath: string) {
	if (!appStore) appStore = useAppStore();

	switch (command) {
		case "refresh":
			await refreshNavTab(fullPath);
			break;
		case "closeCurrent":
			await closeNavTab("one", fullPath);
			break;
		case "closeLeft":
			await closeNavTab("left", fullPath);
			break;
		case "closeRight":
			await closeNavTab("right", fullPath);
			break;
		case "closeOther":
			await closeNavTab("other", fullPath);
			break;
		case "closeAll":
			await closeNavTab("all", fullPath);
			break;
		default:
			ElMessage.warning("未知指令");
			break;
	}
}

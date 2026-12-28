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
import router from "@/router";
import { useNavTabStore, useAppStore } from "@/stores";
import RiRefreshLine from "~icons/ri/refresh-line";
import RiCloseLine from "~icons/ri/close-line";
import RiArrowLeftDoubleLine from "~icons/ri/arrow-left-double-line";
import RiArrowRightDoubleLine from "~icons/ri/arrow-right-double-line";
import RiArrowLeftRightLine from "~icons/ri/arrow-left-right-line";
import RiContractLeftRightLine from "~icons/ri/contract-left-right-line";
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

/** 等待关闭操作提交后，失效实际移除标签的页面缓存。 */
export async function runNavTabAction(action: () => Promise<boolean>) {
	// helper 可由多个组件直接调用，使用 Store 前完成懒初始化。
	if (!navTabStore) navTabStore = useNavTabStore();

	// action 可能保留固定标签，因此不能提前按点击目标直接删除缓存。
	const previousFullPaths = navTabStore.navTabList.map((item) => item.fullPath);
	const committed = await action();

	// 导航失败或 Store 拒绝删除时，不清理任何缓存。
	if (!committed) return;

	const retainedFullPaths = new Set(navTabStore.navTabList.map((item) => item.fullPath));
	const removedFullPaths = previousFullPaths.filter((fullPath) => !retainedFullPaths.has(fullPath));

	await invalidatePageCaches(removedFullPaths);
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
			await runNavTabAction(() => navTabStore.removeNavTab(fullPath));
			break;
		case "closeLeft":
			await runNavTabAction(() => navTabStore.removeLeftNavTab(fullPath));
			break;
		case "closeRight":
			await runNavTabAction(() => navTabStore.removeRightNavTab(fullPath));
			break;
		case "closeOther":
			await runNavTabAction(() => navTabStore.removeOtherNavTab(fullPath));
			break;
		case "closeAll":
			await runNavTabAction(() => navTabStore.removeAllNavTab());
			break;
		default:
			ElMessage.warning("未知指令");
			break;
	}
}

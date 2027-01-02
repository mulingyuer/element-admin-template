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
import { useAppStore } from "@/stores";
import RiRefreshLine from "~icons/ri/refresh-line";
import RiCloseLine from "~icons/ri/close-line";
import RiArrowLeftDoubleLine from "~icons/ri/arrow-left-double-line";
import RiArrowRightDoubleLine from "~icons/ri/arrow-right-double-line";
import RiArrowLeftRightLine from "~icons/ri/arrow-left-right-line";
import RiContractLeftRightLine from "~icons/ri/contract-left-right-line";
import { closeNavTabs } from "@/stores/modules/nav-tab/policy";
import type { NavTabCloseType } from "@/stores/modules/nav-tab/policy";
import { closeNavTab } from "./actions";
import { invalidatePageCaches } from "../../../../components/layout/admin/Main/page-cache-lifecycle";

/** navTab工具指令 */
type NavTabToolKey =
	| "refresh"
	| "closeCurrent"
	| "closeLeft"
	| "closeRight"
	| "closeOther"
	| "closeAll";

export interface NavTabToolsItem {
	icon: Component;
	label: string;
	key: NavTabToolKey;
	disabled: boolean;
}

/** navTab工具静态配置，只保存图标和文案，不存菜单禁用状态 */
const NAV_TAB_TOOLS: ReadonlyArray<Omit<NavTabToolsItem, "disabled">> = [
	{ icon: markRaw(RiRefreshLine), label: "刷新页面", key: "refresh" },
	{ icon: markRaw(RiCloseLine), label: "关闭当前", key: "closeCurrent" },
	{ icon: markRaw(RiArrowLeftDoubleLine), label: "关闭左侧", key: "closeLeft" },
	{ icon: markRaw(RiArrowRightDoubleLine), label: "关闭右侧", key: "closeRight" },
	{ icon: markRaw(RiArrowLeftRightLine), label: "关闭其他", key: "closeOther" },
	{ icon: markRaw(RiContractLeftRightLine), label: "关闭所有", key: "closeAll" }
];

/** 计算工具菜单的禁用状态，复用 closeNavTabs 结果保证菜单与可执行策略一致 */
export function getNavTabTools(
	tabs: AdminApp.NavTabData[],
	targetFullPath: string,
	activeFullPath: string
): NavTabToolsItem[] {
	// 目标已被其他操作移除时，只保留刷新页面可用。
	if (!tabs.some((item) => item.fullPath === targetFullPath)) {
		return NAV_TAB_TOOLS.map((item) => ({ ...item, disabled: item.key !== "refresh" }));
	}

	// 提前算好五种关闭结果，避免在菜单项循环里重复写策略拼装。
	const input = { tabs, targetFullPath, activeFullPath };
	const closeTypeMap = {
		closeCurrent: "one",
		closeLeft: "left",
		closeRight: "right",
		closeOther: "other",
		closeAll: "all"
	} as const;
	const closeDisabledMap: Record<NavTabCloseType, boolean> = {
		one: closeNavTabs({ ...input, type: "one" }).status !== "ready",
		left: closeNavTabs({ ...input, type: "left" }).status !== "ready",
		right: closeNavTabs({ ...input, type: "right" }).status !== "ready",
		other: closeNavTabs({ ...input, type: "other" }).status !== "ready",
		all: closeNavTabs({ ...input, type: "all" }).status !== "ready"
	};

	// 禁用状态每次返回新对象，按 key 关联，与数组下标无关。
	return NAV_TAB_TOOLS.map((item) => ({
		...item,
		disabled: item.key === "refresh" ? false : closeDisabledMap[closeTypeMap[item.key]]
	}));
}

/** 刷新当前目标；非当前标签只失效自身缓存，不影响当前页面。 */
export async function refreshNavTab(fullPath: string) {
	const appStore = useAppStore();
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

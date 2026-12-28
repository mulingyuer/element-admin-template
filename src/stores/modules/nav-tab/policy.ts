/*
 * @Author: mulingyuer
 * @Date: 2026-12-28 21:25:11
 * @LastEditTime: 2026-12-28 22:33:16
 * @LastEditors: mulingyuer
 * @Description: navTab关闭策略
 * @FilePath: \element-admin-template\src\stores\modules\nav-tab\policy.ts
 * 怎么可能会有bug！！！
 */

/** navTab关闭类型 */
export type NavTabCloseType = "one" | "left" | "right" | "other" | "all";

/** navTab关闭计算参数 */
export interface CloseNavTabsInput {
	/** 操作前的标签快照 */
	tabs: AdminApp.NavTabData[];
	/** 本次操作的标签 */
	targetFullPath: string;
	/** 当前路由 */
	activeFullPath: string;
	/** 关闭类型 */
	type: NavTabCloseType;
}

/** navTab关闭计算结果 */
export type CloseNavTabsResult =
	| {
			/** 列表无需变更 */
			status: "unchanged";
			/** 无需变更的原因 */
			reason?: "notFound" | "affix" | "lastTab" | "noClosableTabs";
	  }
	| {
			/** 可以执行关闭 */
			status: "ready";
			/** 关闭后的标签列表 */
			nextTabs: AdminApp.NavTabData[];
			/** 本次实际移除的标签 */
			removedTabs: AdminApp.NavTabData[];
			/** 当前标签被关闭时的回退路由 */
			fallbackFullPath?: string;
	  };

/** 计算标签关闭结果，不处理导航、状态提交和缓存 */
export function closeNavTabs(input: CloseNavTabsInput): CloseNavTabsResult {
	const { tabs, targetFullPath, activeFullPath, type } = input;
	const targetIndex = tabs.findIndex((item) => item.fullPath === targetFullPath);

	// 非关闭全部操作必须找到目标；固定标签不能单独关闭。
	if (type !== "all" && targetIndex === -1) return { status: "unchanged", reason: "notFound" };
	if (type === "one" && tabs[targetIndex]?.affix) {
		return { status: "unchanged", reason: "affix" };
	}
	// 整个列表只剩一个标签时，拒绝关闭最后一个页面；固定标签已在此前拦截。
	if (type === "one" && tabs.length === 1) {
		return { status: "unchanged", reason: "lastTab" };
	}

	let nextTabs: AdminApp.NavTabData[];

	switch (type) {
		case "one":
			// 仅移除目标普通标签。
			nextTabs = tabs.filter((item, index) => index !== targetIndex || item.affix);
			break;
		case "left":
			// 保留目标及其右侧标签，以及目标左侧的固定标签。
			nextTabs = tabs.filter(
				(item, index) => index >= targetIndex || (index < targetIndex && item.affix)
			);
			break;
		case "right":
			// 保留目标及其左侧标签，以及目标右侧的固定标签。
			nextTabs = tabs.filter(
				(item, index) => index <= targetIndex || (index > targetIndex && item.affix)
			);
			break;
		case "other":
			// 只保留目标和固定标签。
			nextTabs = tabs.filter((item) => item.affix || item.fullPath === targetFullPath);
			break;
		case "all":
			nextTabs = tabs.filter((item) => item.affix);
			// 没有固定标签时保留当前页面，维持至少一个标签的约束。
			if (nextTabs.length === 0) {
				nextTabs = tabs.filter((item) => item.fullPath === activeFullPath);
			}
			break;
	}

	// 根据列表差异确定实际移除项，供提交成功后清理页面缓存。
	const removedTabs = tabs.filter(
		(item) => !nextTabs.some((nextItem) => nextItem.fullPath === item.fullPath)
	);
	if (removedTabs.length === 0) return { status: "unchanged", reason: "noClosableTabs" };

	/** 当前标签被关闭时使用的回退路由 */
	let fallbackFullPath: string | undefined;
	/** 当前路由是否已从标签列表移除 */
	const removesActiveTab = !nextTabs.some((item) => item.fullPath === activeFullPath);

	if (removesActiveTab) {
		if (type === "one") {
			// 优先切到右侧相邻标签，已是最后一个时切到左侧相邻标签。
			fallbackFullPath = nextTabs[targetIndex]?.fullPath ?? tabs[targetIndex - 1]?.fullPath;
		} else if (type === "all") {
			// 关闭全部后保留固定标签，取最后一个作为落点。
			fallbackFullPath = nextTabs[nextTabs.length - 1]?.fullPath;
		} else {
			fallbackFullPath = targetFullPath;
		}
	}

	// 无有效落点时不提交，避免出现路由不在任何标签中的状态。
	if (removesActiveTab && !fallbackFullPath) return { status: "unchanged" };
	return { status: "ready", nextTabs, removedTabs, fallbackFullPath };
}

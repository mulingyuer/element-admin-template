/*
 * @Author: mulingyuer
 * @Date: 2026-12-28 21:25:11
 * @LastEditTime: 2026-12-28 21:27:03
 * @LastEditors: mulingyuer
 * @Description: navTab关闭操作
 * @FilePath: \element-admin-template\src\layouts\components\admin\NavTab\actions.ts
 * 怎么可能会有bug！！！
 */
import router from "@/router";
import { NavigationFailureType, isNavigationFailure } from "vue-router";
import { useNavTabStore } from "@/stores";
import { closeNavTabs } from "@/stores/modules/nav-tab/policy";
import type { NavTabCloseType } from "@/stores/modules/nav-tab/policy";
import { invalidatePageCaches } from "../../../../components/layout/admin/Main/page-cache-lifecycle";

/** 执行标签关闭，导航确认后再提交状态和清理缓存。 */
export async function closeNavTab(type: NavTabCloseType, targetFullPath: string): Promise<boolean> {
	const navTabStore = useNavTabStore();
	/** 操作开始时的标签快照 */
	const previousTabs = [...navTabStore.navTabList];
	/** 操作开始时的当前路由 */
	const activeFullPath = router.currentRoute.value.fullPath;
	// 先计算完整结果，策略函数不产生任何副作用。
	const result = closeNavTabs({
		tabs: previousTabs,
		targetFullPath,
		activeFullPath,
		type
	});

	if (result.status === "unchanged") {
		// 仅保留原有的最后页面提示，其余无变化场景静默结束。
		if (result.reason === "lastTab") ElMessage.warning("当前已是最后一个页面");
		return false;
	}

	// 当前标签未被移除时不跳转，被移除时先等待回退导航完成。
	if (result.fallbackFullPath) {
		try {
			const failure = await router.push(result.fallbackFullPath);
			/** 是否重复导航到当前路由 */
			const duplicated = isNavigationFailure(failure, NavigationFailureType.duplicated);

			// 重复导航可接受，其余已识别失败均不提交关闭结果。
			if (isNavigationFailure(failure) && !duplicated) return false;
			if (router.currentRoute.value.fullPath !== result.fallbackFullPath) return false;
		} catch (error) {
			console.error("关闭标签时导航失败", error);
			return false;
		}
	}

	// 等待导航期间若标签已变化，放弃旧操作，避免覆盖新结果。
	/** 标签快照是否仍然有效 */
	const tabsUnchanged =
		previousTabs.length === navTabStore.navTabList.length &&
		previousTabs.every((item, index) => item.fullPath === navTabStore.navTabList[index]?.fullPath);
	if (!tabsUnchanged) return false;

	// 导航与快照均有效后，再提交标签并清理实际移除页面的缓存。
	navTabStore.setNavTabList(result.nextTabs);
	await invalidatePageCaches(result.removedTabs.map((item) => item.fullPath));
	return true;
}

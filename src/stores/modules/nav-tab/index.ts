/*
 * @Author: mulingyuer
 * @Date: 2024-09-30 10:27:38
 * @LastEditTime: 2026-12-21 20:55:00
 * @LastEditors: mulingyuer
 * @Description: navTab数据
 * @FilePath: \element-admin-template\src\stores\modules\nav-tab\index.ts
 * 怎么可能会有bug！！！
 */
import { defineStore } from "pinia";
import { isNavigationFailure } from "vue-router";
import router from "@/router";

export const useNavTabStore = defineStore(
	"nav-tab",
	() => {
		/** navTab列表 */
		const navTabList = ref<Array<AdminApp.NavTabData>>([]);
		function clearNavTabList() {
			navTabList.value = [];
		}

		/** 导航到有效标签后提交关闭结果；导航失败时保留原列表。 */
		async function updateNavTabList(
			nextNavTabList: AdminApp.NavTabData[],
			fallbackFullPath: string
		) {
			const currentFullPath = router.currentRoute.value.fullPath;
			const retainsCurrentRoute = nextNavTabList.some((item) => item.fullPath === currentFullPath);

			if (!retainsCurrentRoute) {
				const result = await router.push(fallbackFullPath);
				// 取消、重定向失败或守卫拒绝时，不提交可能导致路由悬空的列表。
				if (isNavigationFailure(result)) return false;
			}

			navTabList.value = nextNavTabList;
			return true;
		}

		/** 新增navTab */
		function addNavTab(data: AdminApp.NavTabData) {
			if (!data.title) return;
			const findItem = navTabList.value.find((item) => item.fullPath === data.fullPath);
			if (findItem) return;

			navTabList.value.push(data);
		}

		/** 删除指定navTab */
		async function removeNavTab(fullPath: string) {
			const newNavTabList = navTabList.value.filter(
				(item) => item.fullPath !== fullPath || item.affix
			);

			// 当前只剩一个普通标签时，拒绝删除最后一个页面。
			if (
				navTabList.value.length === 1 &&
				navTabList.value[0]?.fullPath === fullPath &&
				!navTabList.value[0]?.affix
			) {
				ElMessage.warning("当前已是最后一个页面");
				return false;
			}

			// 固定标签或不存在的标签没有被删除时，保持原列表。
			if (newNavTabList.length === navTabList.value.length) {
				return false;
			}

			const fallbackFullPath = newNavTabList[newNavTabList.length - 1]?.fullPath ?? fullPath;
			return await updateNavTabList(newNavTabList, fallbackFullPath);
		}

		/** 删除目标左侧的普通标签 */
		async function removeLeftNavTab(fullPath: string) {
			const findIndex = navTabList.value.findIndex((item) => item.fullPath === fullPath);
			if (findIndex === -1) return false;

			const leftAffixList = navTabList.value.slice(0, findIndex).filter((item) => item.affix);
			const newNavTabList = [...leftAffixList, ...navTabList.value.slice(findIndex)];

			// 当前路由若位于被关闭区域，则导航到右键目标。
			return await updateNavTabList(newNavTabList, fullPath);
		}

		/** 删除目标右侧的普通标签 */
		async function removeRightNavTab(fullPath: string) {
			const findIndex = navTabList.value.findIndex((item) => item.fullPath === fullPath);
			if (findIndex === -1) return false;

			const rightAffixList = navTabList.value.slice(findIndex + 1).filter((item) => item.affix);
			const newNavTabList = [...navTabList.value.slice(0, findIndex + 1), ...rightAffixList];

			return await updateNavTabList(newNavTabList, fullPath);
		}

		/** 只保留右键目标和固定标签 */
		async function removeOtherNavTab(fullPath: string) {
			const newNavTabList = navTabList.value.filter(
				(item) => item.affix || item.fullPath === fullPath
			);

			// 当前页面被关闭时，先导航到右键目标。
			return await updateNavTabList(newNavTabList, fullPath);
		}

		/** 关闭全部普通标签 */
		async function removeAllNavTab() {
			const activeFullPath = router.currentRoute.value.fullPath;
			let newNavTabList = navTabList.value.filter((item) => item.affix);

			// 没有固定标签时保留当前页面，维持原有“至少一个标签”约束。
			if (newNavTabList.length === 0) {
				newNavTabList = navTabList.value.filter((item) => item.fullPath === activeFullPath);
			}

			const fallbackFullPath = newNavTabList[newNavTabList.length - 1]?.fullPath ?? activeFullPath;
			return await updateNavTabList(newNavTabList, fallbackFullPath);
		}

		return {
			navTabList,
			clearNavTabList,
			addNavTab,
			removeNavTab,
			removeLeftNavTab,
			removeRightNavTab,
			removeOtherNavTab,
			removeAllNavTab
		};
	},
	{
		persist: true
	}
);

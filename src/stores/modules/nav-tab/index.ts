/*
 * @Author: mulingyuer
 * @Date: 2024-09-30 10:27:38
 * @LastEditTime: 2026-12-28 21:25:48
 * @LastEditors: mulingyuer
 * @Description: navTab数据
 * @FilePath: \element-admin-template\src\stores\modules\nav-tab\index.ts
 * 怎么可能会有bug！！！
 */
import { defineStore } from "pinia";

export const useNavTabStore = defineStore(
	"nav-tab",
	() => {
		/** navTab列表 */
		const navTabList = ref<Array<AdminApp.NavTabData>>([]);

		/** 新增navTab */
		function addNavTab(data: AdminApp.NavTabData) {
			if (!data.title) return;
			const findItem = navTabList.value.find((item) => item.fullPath === data.fullPath);
			if (findItem) return;

			navTabList.value.push(data);
		}

		/** 一次性提交已确认的标签列表 */
		function setNavTabList(list: AdminApp.NavTabData[]) {
			navTabList.value = list;
		}

		/** 清空navTab列表 */
		function clearNavTabList() {
			navTabList.value = [];
		}

		return { navTabList, addNavTab, setNavTabList, clearNavTabList };
	},
	{
		persist: true
	}
);

/*
 * @Author: mulingyuer
 * @Date: 2025-10-12 16:20:48
 * @LastEditTime: 2026-12-28 14:33:00
 * @LastEditors: mulingyuer
 * @Description: 登录退出通用处理hooks
 * @FilePath: \element-admin-template\src\composables\useAuth.ts
 * 怎么可能会有bug！！！
 */
import { useUserStore, useNavTabStore } from "@/stores";
import type { LoginResult } from "@/api/auth";
import { clearPageCaches } from "@/layouts/components/admin/Main/page-cache-lifecycle";

export function useAuth() {
	const userStore = useUserStore();
	const navTabStore = useNavTabStore();

	/** 登录通用处理 */
	async function login(loginResult: LoginResult) {
		// 先销毁旧会话实例，避免新会话复用旧页面状态。
		await clearPageCaches();
		navTabStore.clearNavTabList();
		userStore.setUserData(loginResult);
	}

	/** 退出通用处理 */
	async function logout() {
		userStore.setUserData(null);

		// 等待 KeepAlive 裁剪后再让调用方切换到登录页。
		await clearPageCaches();
		navTabStore.clearNavTabList();
	}

	return {
		login,
		logout
	};
}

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
import { clearComponentWrappers } from "@/layouts/components/admin/Main/component-wrapper-cache";

export function useAuth() {
	const userStore = useUserStore();
	const navTabStore = useNavTabStore();

	/** 登录通用处理 */
	async function login(loginResult: LoginResult) {
		// 先清除旧会话缓存，再写入新用户信息和新会话标签。
		clearComponentWrappers();
		navTabStore.clearNavTabList();
		userStore.setUserData(loginResult);
	}

	/** 退出通用处理 */
	async function logout() {
		userStore.setUserData(null);
		setTimeout(() => {
			// 与现有标签清理保持相同时序，避免退出过程中的路由切换复用缓存。
			clearComponentWrappers();
			navTabStore.clearNavTabList();
		});
	}

	return {
		login,
		logout
	};
}

/*
 * @Author: mulingyuer
 * @Date: 2025-10-12 16:20:48
 * @LastEditTime: 2026-12-20 17:22:43
 * @LastEditors: mulingyuer
 * @Description: 登录退出通用处理hooks
 * @FilePath: \element-admin-template\src\composables\useAuth.ts
 * 怎么可能会有bug！！！
 */
import { useUserStore, useNavTabStore } from "@/stores";
import type { LoginResult } from "@/api/auth";

export function useAuth() {
	const userStore = useUserStore();
	const navTabStore = useNavTabStore();

	/** 登录通用处理 */
	async function login(loginResult: LoginResult) {
		navTabStore.clearNavTabList();
		userStore.setUserData(loginResult);
	}

	/** 退出通用处理 */
	async function logout() {
		userStore.setUserData(null);
		setTimeout(() => {
			navTabStore.clearNavTabList();
		});
	}

	return {
		login,
		logout
	};
}

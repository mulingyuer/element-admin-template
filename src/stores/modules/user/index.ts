/*
 * @Author: mulingyuer
 * @Date: 2024-09-25 11:34:06
 * @LastEditTime: 2026-12-20 17:21:36
 * @LastEditors: mulingyuer
 * @Description: 用户数据模块
 * @FilePath: \element-admin-template\src\stores\modules\user\index.ts
 * 怎么可能会有bug！！！
 */
import { defineStore } from "pinia";
import type { LoginResult, RefreshTokenResult } from "./types";
export type * from "./types";

export const useUserStore = defineStore(
	"user",
	() => {
		/** 用户数据 */
		const userData = ref<LoginResult | null>(null);
		function setUserData(value: LoginResult | null) {
			userData.value = value;
		}
		function setRefreshToken(value: RefreshTokenResult | null) {
			if (!userData.value) return;

			Object.assign(
				userData.value,
				value ?? {
					token: "",
					refreshToken: "",
					tokenExpireTime: 0
				}
			);
		}

		/** token */
		const token = computed(() => userData.value?.token ?? null);
		/** 刷新 token */
		const refreshToken = computed(() => userData.value?.refreshToken ?? null);
		/** token 过期时间（ms） */
		const tokenExpireTime = computed(() => userData.value?.tokenExpireTime ?? null);

		/** 是否登录 */
		const isLogin = computed(() => Boolean(token.value));

		return {
			userData,
			setUserData,
			setRefreshToken,
			token,
			refreshToken,
			tokenExpireTime,
			isLogin
		};
	},
	{
		storage: "localStorage"
	}
);

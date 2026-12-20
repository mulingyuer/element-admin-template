/*
 * @Author: mulingyuer
 * @Date: 2026-12-20 15:46:06
 * @LastEditTime: 2026-12-20 17:25:19
 * @LastEditors: mulingyuer
 * @Description: 项目装配层（构建 http client 单例并注入项目依赖）
 * @FilePath: \element-admin-template\src\request\setup.ts
 * 怎么可能会有bug！！！
 */
import router from "@/router";
import { useUserStore } from "@/stores";
import { useAuth } from "@/composables/useAuth";
import { ElNotification } from "element-plus";
import { createRequest } from "./core/create-request";
import axios, { AxiosError, type AxiosRequestConfig, type AxiosResponse } from "axios";
import type { RequestResult } from "./types";
import type { RefreshTokenResult } from "@/api/auth";

/** 401 处理防抖锁：防止并发请求触发多次退登 */
let isHandlingUnauthorized = false;

/**
 * 关键设计：所有项目依赖通过回调懒解析。
 * - 模块加载期：不调用 useXxx()，不实例化 toast，无任何副作用
 * - 请求发生时：才解析 store / router / composable，规避循环引入与初始化顺序问题
 */
export const { request, raw: axiosInstance } = createRequest({
	defaults: {
		baseURL: import.meta.env.VITE_APP_API_BASE_URL,
		timeout: 15000,
		unpack: true,
		bearerAuth: true,
		enableRetry: true
	},
	getAuthToken: () => useUserStore().token,
	notify: ({ title, message }) => {
		ElNotification({
			title,
			message,
			type: "error",
			position: "top-right"
		});
	},
	getErrorMessage: (error) => {
		if (axios.isCancel(error)) return (error as Error).message ?? "请求被取消";
		if (error instanceof AxiosError) return error.response?.data?.msg ?? error.message;
		if (error instanceof Error) return error.message;
		return "未知错误";
	},
	unpacker: (response: AxiosResponse<RequestResult>) => {
		return response.data.data;
	},
	isBusinessError: (response) => {
		const { unpack } = response.config;

		// 未开启解包：响应结构由调用方自理，不做业务错误判定
		if (unpack !== true) return { ok: true };

		// 开启解包：响应必须符合 RequestResult 结构
		if (typeof response.data !== "object" || response.data === null) {
			return { ok: false, message: "响应数据不存在或格式错误" };
		}

		const { code, msg } = response.data as RequestResult;
		if (code !== 200) {
			return { ok: false, message: msg || "系统处理失败" };
		}

		return { ok: true };
	},
	onUnauthorized: (error, refreshFailed) => {
		if (isHandlingUnauthorized) return;
		isHandlingUnauthorized = true;

		// 针对并发 401 且刷新失败的场景，通过修改 config 阻止后续并发请求重复弹出 notify 提示
		if (error.config) {
			error.config.showErrorMessage = false;
		}

		const message = refreshFailed ? "登录已过期，请重新登录" : "请先登录以访问该资源";

		ElNotification.error({
			title: "登录状态失效",
			message
		});

		useAuth()
			.logout()
			.finally(() => {
				router.replace({
					name: "Login",
					query: { redirect: router.currentRoute.value.fullPath }
				});
				isHandlingUnauthorized = false;
			});
	},
	tokenRefresh: {
		doRefresh: async () => {
			const userStore = useUserStore();
			const refreshToken = userStore.refreshToken;
			if (!refreshToken) return false;

			try {
				const result = await request<RefreshTokenResult>({
					url: "/user/refresh-token",
					method: "POST",
					data: { refreshToken },
					skipTokenRefresh: true,
					bearerAuth: false,
					showErrorMessage: false
				});

				userStore.setRefreshToken(result);
				return true;
			} catch {
				return false;
			}
		}
	}
});

/**
 * 无鉴权请求：复用同一 axios 实例，默认 `bearerAuth: false` + `skipTokenRefresh: true`。
 *
 * 适用于登录、注册、忘记密码、刷新 token 等不需要自动注入 token、
 * 也不参与 401 自动刷新流程的接口。调用方仍可在 `config` 中显式覆盖默认值。
 */
export function publicRequest<T>(config: AxiosRequestConfig) {
	return request<T>({
		bearerAuth: false,
		skipTokenRefresh: true,
		...config
	});
}

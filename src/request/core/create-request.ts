/*
 * @Author: mulingyuer
 * @Date: 2026-12-20 15:46:06
 * @LastEditTime: 2026-12-20 16:17:07
 * @LastEditors: mulingyuer
 * @Description: 请求创建工厂
 * @FilePath: \element-admin-template\src\request\core\create-request.ts
 * 怎么可能会有bug！！！
 */
import axios, { type AxiosError, type AxiosRequestConfig } from "axios";
import axiosRetry, { isNetworkOrIdempotentRequestError } from "axios-retry";
import { isRetryError, shouldShowErrorMessage } from "./error-utils";
import { createTokenRefresher } from "./token-refresher";
import type {
	CreateRequestOptions,
	CreateRequestOptionsWithBearerAuth,
	CreateRequestOptionsWithoutBearerAuth,
	ErrorMessageGetter,
	RequestClient,
	RetryConfig
} from "./types";

/** 兜底错误消息提取：取消 → 取消原因，Error → message，其他 → 未知错误 */
const defaultGetErrorMessage: ErrorMessageGetter = (error) => {
	if (axios.isCancel(error)) return (error as Error).message ?? "请求被取消";
	if (error instanceof Error) return error.message;
	return "未知错误";
};

/** 失败重试默认配置 */
const DEFAULT_RETRY_CONFIG = {
	retries: 3, // 重试次数
	retryDelay: (n) => n * 800, // 重试间隔
	// 默认重试条件：仅网络错误且 config.enableRetry === true 的请求会被重试
	retryCondition: (error) => {
		return error.config?.enableRetry === true && isNetworkOrIdempotentRequestError(error);
	},
	// 默认重试失败回调：由 notify 和 getErrorMessage 组合提供用户通知
	onMaxRetryTimesExceeded: (error, _retryCount, options) => {
		const { notify, getErrorMessage } = options;
		if (notify && shouldShowErrorMessage(error)) {
			notify({ title: "请求失败", message: getErrorMessage(error), kind: "retry" });
		}
	}
} satisfies RetryConfig;

/**
 * 创建请求客户端。
 * @param options 客户端配置，包含实例默认配置与各类回调
 * @returns 请求客户端：`request` 用于发起请求，`raw` 为原始 axios 实例
 * @remarks
 * 使用重载签名而非单一联合类型签名，使调用处对象字面量的属性悬停提示
 * 能读取各分支的 JSDoc；默认 `defaults.bearerAuth: true` 时必须提供 `getAuthToken`。
 */
export function createRequest(options: CreateRequestOptionsWithBearerAuth): RequestClient;
export function createRequest(options: CreateRequestOptionsWithoutBearerAuth): RequestClient;
export function createRequest(options: CreateRequestOptions): RequestClient;
export function createRequest(options: CreateRequestOptions): RequestClient {
	const {
		defaults,
		retry,
		unpacker,
		getAuthToken,
		notify,
		isBusinessError,
		onUnauthorized,
		tokenRefresh
	} = options;
	const getErrorMessage: ErrorMessageGetter = options.getErrorMessage ?? defaultGetErrorMessage;

	// 校验鉴权配置
	if (defaults?.bearerAuth === true && typeof getAuthToken !== "function") {
		throw new Error("bearerAuth: true 需要 createRequest 注入 getAuthToken");
	}

	// 创建 axios 实例
	const instance = axios.create(defaults);

	// 创建 token 刷新队列（启用刷新时）
	const refresher = tokenRefresh ? createTokenRefresher(tokenRefresh.doRefresh) : null;

	// 装配失败重试
	axiosRetry(instance, {
		...DEFAULT_RETRY_CONFIG,
		...retry,
		onMaxRetryTimesExceeded: (error, retryCount) => {
			const handler =
				retry?.onMaxRetryTimesExceeded ?? DEFAULT_RETRY_CONFIG.onMaxRetryTimesExceeded;
			return handler(error, retryCount, { notify, getErrorMessage });
		}
	});

	// 请求拦截器：注入鉴权 token
	instance.interceptors.request.use((config) => {
		const { bearerAuth, headers, _forceBearerAuth } = config;

		if (bearerAuth === true && getAuthToken) {
			// _forceBearerAuth: true 时强制覆盖；否则保留调用方手动指定的 Authorization
			if (_forceBearerAuth === true || !headers.Authorization) {
				const token = getAuthToken(config);
				if (token) config.headers.set("Authorization", `Bearer ${token}`);
			}
		}

		return config;
	});

	// 响应拦截器：业务错误判定 + 错误通知 + 401 处理
	instance.interceptors.response.use(
		(response) => {
			if (isBusinessError && notify && response.config.showErrorMessage !== false) {
				const result = isBusinessError(response);
				if (!result.ok) {
					const message = result.message ?? "系统处理失败";
					notify({
						title: "业务提示",
						message,
						kind: "business"
					});

					return Promise.reject(new Error(message));
				}
			}

			return response;
		},
		async (error) => {
			// 重试期间的中间错误：吞掉，等 onMaxRetryTimesExceeded 兜底
			if (isRetryError(error)) return Promise.reject(error);

			const status = error?.response?.status;
			const cfg = error?.config as AxiosRequestConfig | undefined;

			// 401 处理
			if (status === 401) {
				// 启用刷新且未跳过：尝试刷新一次，成功则用新 token 重试
				if (refresher && cfg && cfg.skipTokenRefresh !== true) {
					const ok = await refresher.refresh();
					if (ok) {
						// 仅当原请求已携带 Authorization 时才强制覆盖；否则保持默认注入逻辑
						const hadAuthHeader = !!cfg.headers?.Authorization;
						const retryConfig: AxiosRequestConfig = {
							...cfg,
							skipTokenRefresh: true,
							_forceBearerAuth: hadAuthHeader
						};

						return instance.request(retryConfig);
					}

					// 刷新失败：走未授权处理，并标记 refreshFailed 为 true
					handleUnauthorized(error, true);
					return Promise.reject(error);
				}

				// 跳过刷新 / 未启用刷新：统一走未授权处理，并标记 refreshFailed 为 false
				handleUnauthorized(error, false);
				return Promise.reject(error);
			}

			// 其他错误：通用通知
			if (notify && shouldShowErrorMessage(error)) {
				notify({ title: "网络错误", message: getErrorMessage(error), kind: "http" });
			}

			return Promise.reject(error);
		}
	);

	// 401 复用处理函数
	function handleUnauthorized(error: AxiosError, refreshFailed?: boolean) {
		onUnauthorized?.(error, refreshFailed);
		if (notify && shouldShowErrorMessage(error)) {
			notify({ title: "授权失效", message: getErrorMessage(error), kind: "http" });
		}
	}

	/** 业务侧请求入口：根据 config.unpack 决定是否走 unpacker 解包 */
	async function request<T>(config: AxiosRequestConfig): Promise<T> {
		const response = await instance.request(config);
		const { unpack } = response.config;

		if (typeof unpacker === "function" && unpack === true) {
			return unpacker<T>(response, config);
		}

		return response.data;
	}

	return {
		request,
		raw: instance
	};
}

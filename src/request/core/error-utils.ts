/*
 * @Author: mulingyuer
 * @Date: 2026-12-20 15:46:06
 * @LastEditTime: 2026-12-20 16:16:49
 * @LastEditors: mulingyuer
 * @Description: 错误工具函数（纯函数，无业务依赖）
 * @FilePath: \element-admin-template\src\request\core\error-utils.ts
 * 怎么可能会有bug！！！
 */
import axios, { AxiosError } from "axios";
import { isNetworkOrIdempotentRequestError } from "axios-retry";

/** 需要视为"网络不通"的 error code 集合 */
export const NETWORK_ERROR_CODES = new Set([
	"ECONNABORTED", // 连接中止（常见于超时）
	"ECONNREFUSED", // 服务器拒绝连接
	"ECONNRESET", // 连接被对端重置
	"ENOTFOUND", // DNS 解析失败
	"ETIMEDOUT", // 连接/读取超时
	"EHOSTUNREACH", // 路由不可达
	"ERR_NETWORK", // 通用网络错误
	"ERR_INTERNET_DISCONNECTED", // 本地网络已断开
	"ERR_NETWORK_CHANGED", // 网络切换导致请求中断
	"ERR_CONNECTION_TIMED_OUT", // 连接超时
	"ERR_NAME_NOT_RESOLVED" // DNS 解析失败（浏览器侧）
]);

/**
 * 是否是可重试的错误（仅网络错误且 config.enableRetry === true 的请求会被重试）
 */
export function isRetryableError(error: unknown): boolean {
	if (!(error instanceof AxiosError)) return false;
	const isEnabled = error.config?.enableRetry === true;
	return isEnabled && isNetworkOrIdempotentRequestError(error);
}

/**
 * 是否是 axios-retry 重试过程中产生的中间错误。
 * 重试未结束时这类错误应被吞掉，由 onMaxRetryTimesExceeded 统一兜底通知。
 */
export function isRetryError(error: unknown): boolean {
	return isRetryableError(error);
}

/** 是否是主动取消的请求错误 */
export function isCancelError(error: unknown): boolean {
	return axios.isCancel(error);
}

/** 是否是网络层错误（无响应、连接失败等） */
export function isNetworkError(error: unknown): boolean {
	if (!error || typeof error !== "object" || !("code" in error)) return false;
	const code = (error as { code?: unknown }).code;
	return typeof code === "string" && NETWORK_ERROR_CODES.has(code);
}

/**
 * 是否应向用户展示错误通知。
 *
 * - `showErrorMessage` 显式为 `false` → 静默，不通知
 * - 取消请求 → 由 `showCancelErrorMessage` 决定（仅显式 `true` 才通知）
 * - 其他错误 → 通知
 */
export function shouldShowErrorMessage(error: unknown): boolean {
	const cfg = (error as AxiosError)?.config;
	if (cfg?.showErrorMessage === false) return false;
	if (axios.isCancel(error)) {
		return cfg?.showCancelErrorMessage === true;
	}
	return true;
}

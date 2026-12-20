/*
 * @Author: mulingyuer
 * @Date: 2026-12-20 15:46:06
 * @LastEditTime: 2026-12-20 16:17:18
 * @LastEditors: mulingyuer
 * @Description: 请求核心类型定义
 * @FilePath: \element-admin-template\src\request\core\types.ts
 * 怎么可能会有bug！！！
 */
import type { AxiosError, AxiosInstance, AxiosRequestConfig, AxiosResponse } from "axios";
import type { IAxiosRetryConfig } from "axios-retry";

/** 错误通知分类，业务侧可据此渲染不同样式 */
export type NotifyKind =
	| "http" // HTTP 层错误（含网络错误、状态码错误）
	| "business" // 业务约定错误（如 code !== 200）
	| "retry"; // 失败重试达到上限后的最终错误

/** 错误通知载荷 */
export interface NotifyPayload {
	/** 通知标题 */
	title: string;
	/** 通知正文 */
	message: string;
	/** 通知分类 */
	kind: NotifyKind;
}

/** 通知函数：由业务侧注入，统一对接 toast / message 等 UI */
export type NotifyFn = (payload: NotifyPayload) => void;

/** 错误消息提取函数：从任意错误中得到一条可展示的文本 */
export type ErrorMessageGetter = (error: unknown) => string;

/** 响应解包函数：把 AxiosResponse 解为业务最终需要的数据；默认实现见 create-request */
export type Unpacker = <T = any>(response: AxiosResponse, config: AxiosRequestConfig) => T;

/** 重试达到上限时的兜底处理（携带通知与错误消息提取能力） */
export type OnMaxRetryTimesExceeded = (
	error: AxiosError,
	retryCount: number,
	ctx: { notify?: NotifyFn; getErrorMessage: ErrorMessageGetter }
) => Promise<void> | void;

/** 失败重试配置（在 axios-retry 基础上扩展 ctx） */
export type RetryConfig = Omit<IAxiosRetryConfig, "onMaxRetryTimesExceeded"> & {
	onMaxRetryTimesExceeded?: OnMaxRetryTimesExceeded;
};

/** 鉴权 token 提取函数：返回字符串则注入到 Authorization；返回空值表示不注入 */
export type AuthTokenGetter = (config: AxiosRequestConfig) => string | null | undefined;

/** 业务错误判定结果 */
export interface BusinessErrorResult {
	/** 业务是否成功 */
	ok: boolean;
	/** 业务失败时的错误消息 */
	message?: string;
}

/** 业务错误判定函数：返回 ok=false 时触发业务错误通知 */
export type BusinessErrorChecker = (response: AxiosResponse) => BusinessErrorResult;

/** 401 / 鉴权失效回调 */
export type OnUnauthorized = (error: AxiosError, refreshFailed?: boolean) => void;

/** 刷新 token 配置 */
export interface TokenRefreshConfig {
	/**
	 * 刷新策略：返回 true 表示刷新成功，可继续重发原请求；
	 * 返回 false 表示刷新失败，原请求走 onUnauthorized 流程。
	 */
	doRefresh: () => Promise<boolean>;
}

/**
 * 创建请求客户端的参数。
 *
 * 类型层约束：当 `defaults.bearerAuth === true` 时（项目级默认开启鉴权），
 * `getAuthToken` 必填；其他场景 `getAuthToken` 可选。
 *
 * 说明：单次请求层面（`instance.request({ bearerAuth: true })`）由于 axios
 * 全局类型扩展无法做联合约束，由工厂在请求拦截器内运行时兜底校验。
 */
export type CreateRequestOptions =
	| (CreateRequestOptionsBase & {
			defaults: AxiosRequestConfig & { bearerAuth: true };
			getAuthToken: AuthTokenGetter;
	  })
	| (CreateRequestOptionsBase & {
			defaults?: AxiosRequestConfig & { bearerAuth?: false };
			getAuthToken?: AuthTokenGetter;
	  });

interface CreateRequestOptionsBase {
	/** 失败重试配置 */
	retry?: RetryConfig;
	/** 错误通知函数 */
	notify?: NotifyFn;
	/** 错误消息提取函数 */
	getErrorMessage?: ErrorMessageGetter;
	/** 响应解包函数 */
	unpacker?: Unpacker;
	/** 业务错误判定函数 */
	isBusinessError?: BusinessErrorChecker;
	/** 401 / 鉴权失效回调 */
	onUnauthorized?: OnUnauthorized;
	/** 刷新 token 配置；不传则不启用自动刷新（401 直接走 onUnauthorized） */
	tokenRefresh?: TokenRefreshConfig;
}

/** 请求客户端 */
export interface RequestClient {
	/** 发起请求并返回解包后的业务数据 */
	request<T>(config: AxiosRequestConfig): Promise<T>;
	/** 原始 axios 实例，仅用于极少数需要直接操作的高级场景 */
	raw: AxiosInstance;
}

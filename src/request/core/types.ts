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
	/** 通知标题，例如"业务提示""网络错误""请求失败" */
	title: string;
	/** 通知正文：业务错误取 `BusinessErrorResult.message`，其他错误由 `getErrorMessage` 生成 */
	message: string;
	/** 通知分类，业务侧可据此渲染不同样式或文案前缀 */
	kind: NotifyKind;
}

/**
 * 错误通知函数：由业务侧注入，统一对接 toast / message 等 UI。
 * @param payload 通知载荷，包含标题、正文与分类
 * @remarks 触发时机：业务错误（`kind: "business"`）、HTTP 错误（`kind: "http"`）、
 * 401 未恢复时的"授权失效"通知、重试耗尽（`kind: "retry"`）；
 * `showErrorMessage: false` 的请求不会触发通知。
 */
export type NotifyFn = (payload: NotifyPayload) => void;

/**
 * 错误消息提取函数：从任意错误中提取一条可展示的文本。
 * @param error 原始错误，可能是 AxiosError、取消错误、Error 或其他未知值
 * @returns 用于通知正文的字符串
 * @defaultValue 取消错误取取消原因或"请求被取消"；Error 取 `error.message`；其他返回"未知错误"
 */
export type ErrorMessageGetter = (error: unknown) => string;

/**
 * 响应解包函数：把 AxiosResponse 解为业务最终需要的数据。
 * @param response 原始 axios 响应
 * @param config 调用 `request(config)` 时传入的原始请求配置（非 `response.config`）
 * @returns 解包后的业务数据，作为 `request()` 的返回值
 * @remarks 仅在请求配置 `unpack: true` 且已注入本函数时调用；
 * 未注入或 `unpack` 不为 `true` 时直接返回 `response.data`。
 */
export type Unpacker = <T = any>(response: AxiosResponse, config: AxiosRequestConfig) => T;

/**
 * 重试次数耗尽后的兜底处理。
 * @param error 最后一次重试失败产生的 AxiosError
 * @param retryCount 已执行的重试次数
 * @param ctx 通知与错误消息提取能力，由 `createRequest` 注入
 * @returns 可返回 Promise，axios-retry 会等待其完成
 * @remarks 默认实现会通过 `notify` 发送 `kind: "retry"` 的"请求失败"通知（受 `showErrorMessage` 约束）；
 * 传入 `retry.onMaxRetryTimesExceeded` 时会完全替换默认实现。
 */
export type OnMaxRetryTimesExceeded = (
	error: AxiosError,
	retryCount: number,
	ctx: { notify?: NotifyFn; getErrorMessage: ErrorMessageGetter }
) => Promise<void> | void;

/**
 * 失败重试配置：在 axios-retry 配置基础上扩展 `onMaxRetryTimesExceeded`。
 * @remarks 与默认配置按属性浅合并，传入的属性覆盖默认值。默认配置：
 * - `retries: 3`
 * - `retryDelay: (n) => n * 800`（毫秒）
 * - `retryCondition: enableRetry === true 且为网络错误或幂等请求错误`
 * - `onMaxRetryTimesExceeded: 通过 notify 提示"请求失败"`
 *
 * 请求是否真正重试还取决于单次请求的 `enableRetry`。
 */
export type RetryConfig = Omit<IAxiosRetryConfig, "onMaxRetryTimesExceeded"> & {
	onMaxRetryTimesExceeded?: OnMaxRetryTimesExceeded;
};

/**
 * 鉴权 Token 提取函数。
 * @param config 当前请求配置，可按需读取业务字段
 * @returns 非空字符串时注入 `Authorization: Bearer <token>`；返回空值表示本次不注入
 * @remarks
 * 同步调用，仅在请求 `bearerAuth === true` 时调用。
 * 请求已手动设置 `Authorization` 且未标记 `_forceBearerAuth` 时不会调用。
 */
export type AuthTokenGetter = (config: AxiosRequestConfig) => string | null | undefined;

/** 业务错误判定结果 */
export interface BusinessErrorResult {
	/** 业务是否成功；为 `false` 时触发业务错误通知并拒绝请求 */
	ok: boolean;
	/** 业务失败时的错误消息；缺省时使用"系统处理失败" */
	message?: string;
}

/**
 * 业务错误判定函数：在响应成功（2xx）后检查服务端业务状态。
 * @param response 原始 axios 响应
 * @returns 判定结果；`ok: false` 时通过 `notify` 发送 `kind: "business"` 通知，并以 Error 拒绝请求
 * @remarks
 * 同步调用，仅在 `createRequest` 同时注入了 `isBusinessError` 与 `notify`，
 * 且请求配置 `showErrorMessage !== false` 时执行。
 * 返回 `ok: false` 时通知正文优先使用 `message`，缺省为"系统处理失败"；拒绝的 Error 使用同一文本。
 */
export type BusinessErrorChecker = (response: AxiosResponse) => BusinessErrorResult;

/**
 * 401 / 鉴权失效回调。
 * @param error 触发 401 的 AxiosError
 * @param refreshFailed 是否经历过失败的 Token 刷新：`true` 表示已尝试刷新但失败；
 * `false` 表示未配置 `tokenRefresh`、请求设置了 `skipTokenRefresh: true` 或跳过刷新
 * @remarks 收到 401 且无法自动恢复时同步调用，早于 `notify` 的"授权失效"通知；
 * 回调抛出的异常不会被吞掉。
 */
export type OnUnauthorized = (error: AxiosError, refreshFailed?: boolean) => void;

/** 刷新 Token 配置；传入后才会启用 401 自动刷新流程 */
export interface TokenRefreshConfig {
	/**
	 * 执行 Token 刷新。
	 * @returns 刷新是否成功：`true` 表示新 Token 已就绪，可用新 Token 重发原请求；
	 * `false` 表示刷新失败，原请求进入 `onUnauthorized(error, true)`
	 * @remarks
	 * 必须返回 Promise；并发 401 会共享同一个进行中的刷新 Promise，不会重复发起刷新。
	 * 抛出的异常或 rejected Promise 按返回 `false` 处理。
	 */
	doRefresh: () => Promise<boolean>;
}

/**
 * `createRequest` 各配置分支共享的属性。
 * @remarks `defaults` 与 `getAuthToken` 因存在条件必填关系，分别声明在
 * {@link CreateRequestOptionsWithBearerAuth} 与 {@link CreateRequestOptionsWithoutBearerAuth} 中。
 */
interface CreateRequestOptionsBase {
	/**
	 * 失败重试配置，与内置默认配置按属性浅合并。
	 * @remarks 默认 `retries: 3`、重试间隔 `n * 800` ms；请求是否真正重试还由单次请求的 `enableRetry` 决定。
	 */
	retry?: RetryConfig;
	/**
	 * 错误通知函数，注入后才会在业务错误、HTTP 错误、401 失效和重试耗尽时发送通知。
	 * @remarks
	 * 回调参数为 `NotifyPayload`（`title`、`message`、`kind`），无返回值。
	 * 未注入时既不会发送通知，`isBusinessError` 也不会被调用。
	 */
	notify?: NotifyFn;
	/**
	 * 错误消息提取函数，将未知错误转换为通知正文。
	 * @remarks 回调参数为原始错误 `unknown`，返回用于通知展示的字符串。
	 * 未注入时使用内置兜底实现。
	 * @defaultValue 取消错误取取消原因或"请求被取消"；Error 取 `message`；其他返回"未知错误"
	 */
	getErrorMessage?: ErrorMessageGetter;
	/**
	 * 响应解包函数，仅在单次请求 `unpack: true` 时调用。
	 * @remarks 回调参数为 `AxiosResponse` 与 `request(config)` 的原始请求配置，返回解包后的业务数据。
	 * 未注入时即使 `unpack: true` 也直接返回 `response.data`。
	 */
	unpacker?: Unpacker;
	/**
	 * 业务错误判定函数。响应成功时检查业务状态，返回 `ok: false` 会触发通知并拒绝请求。
	 * @remarks
	 * 回调参数为 `AxiosResponse`，返回 `BusinessErrorResult`（`ok`、`message?`），同步调用。
	 * 依赖 `notify`：未注入 `notify` 或请求 `showErrorMessage: false` 时不会执行。
	 */
	isBusinessError?: BusinessErrorChecker;
	/**
	 * 401 / 鉴权失效回调。
	 * @remarks
	 * 回调参数为 401 的 `AxiosError` 与 `refreshFailed`（是否经历过失败的刷新），无返回值。
	 * 收到 401 且无法通过刷新恢复时调用；刷新失败时 `refreshFailed` 为 `true`。
	 */
	onUnauthorized?: OnUnauthorized;
	/**
	 * Token 自动刷新配置；配置后 401 才进入自动刷新流程。
	 * @remarks
	 * `doRefresh` 无参数，返回 `Promise<boolean>`：`true` 表示刷新成功并重发原请求，`false` 进入 `onUnauthorized(error, true)`。
	 * 未配置时 401 直接进入 `onUnauthorized(error, false)`；请求设置 `skipTokenRefresh: true` 时也会跳过刷新。
	 */
	tokenRefresh?: TokenRefreshConfig;
}

/**
 * 配置分支：默认开启 Bearer 鉴权（`defaults.bearerAuth: true`），因此必须注入 `getAuthToken`。
 */
export type CreateRequestOptionsWithBearerAuth = CreateRequestOptionsBase & {
	/**
	 * axios 实例默认配置，可同时设置请求模块自定义字段（如 `unpack`、`enableRetry`）。
	 * @remarks 传给 `axios.create()` 作为实例默认值，单次请求配置可覆盖同名字段；
	 * 本分支中 `bearerAuth` 固定为 `true`，请求拦截器会为未手动设置 `Authorization` 的请求注入 Bearer Token。
	 */
	defaults: AxiosRequestConfig & { bearerAuth: true };
	/**
	 * 当前 Token 获取器；默认开启 Bearer 鉴权时必填。
	 * @remarks 缺少本函数时 `createRequest` 会在创建阶段抛出错误；返回空值表示本次不注入 `Authorization` 头。
	 */
	getAuthToken: AuthTokenGetter;
};

/**
 * 配置分支：默认未开启 Bearer 鉴权（`defaults.bearerAuth` 未声明或为 `false`），`getAuthToken` 可选。
 */
export type CreateRequestOptionsWithoutBearerAuth = CreateRequestOptionsBase & {
	/**
	 * axios 实例默认配置，可同时设置请求模块自定义字段（如 `unpack`、`enableRetry`）。
	 * @remarks 传给 `axios.create()` 作为实例默认值，单次请求配置可覆盖同名字段；
	 * 本分支不默认开启 Bearer 鉴权，请求需显式设置 `bearerAuth: true` 才会注入 Token。
	 */
	defaults?: AxiosRequestConfig & { bearerAuth?: false };
	/**
	 * 当前 Token 获取器；默认未开启 Bearer 鉴权时可选。
	 * @remarks 仅在单次请求显式 `bearerAuth: true` 时生效；未注入时即使请求开启 `bearerAuth` 也不会注入 `Authorization` 头。
	 */
	getAuthToken?: AuthTokenGetter;
};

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
	| CreateRequestOptionsWithBearerAuth
	| CreateRequestOptionsWithoutBearerAuth;

/** 请求客户端 */
export interface RequestClient {
	/**
	 * 发起请求。
	 * @param config 单次请求配置，可覆盖 `defaults` 中的同名配置，并支持自定义字段（如 `unpack`、`enableRetry`）
	 * @returns 请求配置 `unpack: true` 且已注入 `unpacker` 时为解包后的业务数据，否则为 `response.data`
	 * @remarks 业务错误、HTTP 错误与重试耗尽都会以 rejected Promise 结束
	 */
	request<T>(config: AxiosRequestConfig): Promise<T>;
	/**
	 * 原始 axios 实例。
	 * @remarks 已装配鉴权、业务错误、通知、401 刷新与重试逻辑，仅供极少数需要直接操作的高级场景使用；
	 * 常规请求请使用 `request`。
	 */
	raw: AxiosInstance;
}

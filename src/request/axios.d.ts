/*
 * @Author: mulingyuer
 * @Date: 2026-12-20 15:46:06
 * @LastEditTime: 2026-12-20 16:17:31
 * @LastEditors: mulingyuer
 * @Description: axios 类型扩展（为 AxiosRequestConfig 增加业务侧自定义字段）
 * @FilePath: \element-admin-template\src\request\axios.d.ts
 * 怎么可能会有bug！！！
 */
import "axios";

declare module "axios" {
	export interface AxiosRequestConfig {
		/**
		 * 是否允许当前请求参与 axios-retry 失败重试。
		 * @defaultValue 未声明或 `false` 时不重试；项目 `setup.ts` 在 `defaults` 中默认设为 `true`，可在单次请求中以 `false` 关闭
		 * @remarks 仅当请求实际失败且满足重试条件（网络错误或幂等请求错误）且 `enableRetry === true` 时才会重试
		 */
		enableRetry?: boolean;
		/**
		 * 是否允许错误通知。
		 * @defaultValue 项目 `setup.ts` 在 `defaults` 中默认设为 `true`；核心未显式设置时不弹通知
		 * @remarks 设为 `false` 时优先于 `showCancelErrorMessage`，且响应拦截器会跳过 `isBusinessError` 业务错误判定
		 */
		showErrorMessage?: boolean;
		/**
		 * 传 `true` 时取消请求也弹错误通知；未声明或 `false` 时取消静默。
		 *
		 * 注意：`showErrorMessage` 优先级高于本字段，若 `showErrorMessage` 为 `false` 则一律不通知。
		 *
		 * @example
		 * ```ts
		 * const controller = new AbortController();
		 * instance.get("/path", {
		 *   signal: controller.signal,
		 *   showErrorMessage: true,
		 *   showCancelErrorMessage: true
		 * });
		 * controller.abort("用户主动取消");
		 * ```
		 */
		showCancelErrorMessage?: boolean;
		/**
		 * 是否由 `unpacker` 解包响应。
		 * @defaultValue 未声明或 `false` 时返回 `response.data`；项目 `setup.ts` 在 `defaults` 中默认设为 `true`
		 * @remarks 设为 `true` 且 `createRequest` 已注入 `unpacker` 时才调用解包函数；未注入 `unpacker` 时仍返回 `response.data`
		 */
		unpack?: boolean;
		/**
		 * 是否自动注入 `Authorization: Bearer <token>` 请求头。
		 * @defaultValue 核心未声明时 `false`；项目 `setup.ts` 在 `defaults` 中默认设为 `true`，可在单次请求中以 `false` 关闭
		 * @remarks
		 * 仅在 `createRequest` 注入 `getAuthToken` 时才能注入成功：
		 * - 项目级 `defaults.bearerAuth: true` 但缺少 `getAuthToken`，`createRequest` 创建阶段直接抛错
		 * - 单次请求开启 `bearerAuth: true` 但未注入 `getAuthToken`，拦截器静默跳过注入
		 *
		 * 默认仅当请求未手动设置 `Authorization` 时才注入，以保留调用方自定义鉴权头。
		 * 单独命名为 `bearerAuth` 是为了避开 axios 原生 `auth?: AxiosBasicCredentials`（HTTP Basic Auth）字段。
		 */
		bearerAuth?: boolean;
		/**
		 * 是否跳过 401 自动刷新 Token 流程。
		 * @defaultValue `false`，即收到 401 时若已配置 `tokenRefresh` 会尝试刷新并重发原请求
		 * @remarks
		 * 设为 `true` 时收到 401 不会触发刷新，但仍会进入 401 未授权处理：
		 * 调用 `onUnauthorized(error, false)`，并在 `showErrorMessage !== false` 时发送"授权失效"通知。
		 * 因此本标记只跳过刷新，不会静默 401；需要静默时请同时设置 `showErrorMessage: false`。
		 *
		 * 典型场景：
		 * - 刷新 Token 的接口本身（防止 401 触发递归刷新）
		 * - 登录、登出等不需要自动续期的接口
		 */
		skipTokenRefresh?: boolean;
		/**
		 * 内部标记：强制注入最新 Bearer Token，覆盖已有的 `Authorization` 头。
		 * @internal 仅供 core 层 401 刷新重发流程使用，业务代码不应设置。
		 * @remarks
		 * 默认情况下，请求拦截器仅在 `Authorization` 缺省时才注入 Token，
		 * 以允许调用方手动指定鉴权头。401 刷新成功后重发原请求时，
		 * 需通过此标记绕过该守卫，用 `getAuthToken()` 取最新 Token 重新注入。
		 */
		_forceBearerAuth?: boolean;
	}
}

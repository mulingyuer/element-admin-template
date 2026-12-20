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
		/** 传 `true` 时启用 axios-retry 失败重试；未声明或 `false` 不重试 */
		enableRetry?: boolean;
		/** 传 `false` 时静默，不弹错误通知；未声明或 `true` 时弹通知 */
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
		/** 传 `true` 时由 `unpacker` 解包响应；未声明或 `false` 时返回原始 `response.data` */
		unpack?: boolean;
		/**
		 * 传 `true` 时自动注入 `Authorization: Bearer <token>` 请求头。
		 *
		 * 注意：需要 `createRequest` 已注入 `getAuthToken`，否则运行时抛错。
		 *
		 * 单独命名为 `bearerAuth` 是为了避开 axios 原生 `auth?: AxiosBasicCredentials`（HTTP Basic Auth）字段。
		 */
		bearerAuth?: boolean;
		/**
		 * 传 `true` 时跳过 401 自动刷新流程。
		 *
		 * 当请求携带此标记时：
		 * - 收到 401 不会触发 token 刷新
		 * - 收到 401 在 core 层完全静默（不 notify、不 onUnauthorized），由调用方自行处理
		 *
		 * **注意**：静默是此标记的副作用。若需要"跳过刷新但仍走 `onUnauthorized`"，此标记不适用。
		 *
		 * 典型场景：
		 * - 刷新 token 的接口本身（防止 401 触发递归刷新）
		 * - 登录、登出等不需要自动续期的接口
		 * - 公开接口希望 401 静默失败、不跳转登录页
		 */
		skipTokenRefresh?: boolean;
		/**
		 * 内部标记：强制注入最新 Bearer token，覆盖已有的 `Authorization` 头。
		 *
		 * 默认情况下，请求拦截器仅在 `Authorization` 缺省时才注入 token，
		 * 以允许调用方手动指定鉴权头。401 重发场景下需绕过这层守卫，
		 * 用 `getAuthToken()` 拿到最新 token 重新注入。
		 *
		 * 仅供 core 层刷新流程内部使用，业务侧不应直接使用（会覆盖手动设置的 `Authorization` 头）。
		 */
		_forceBearerAuth?: boolean;
	}
}

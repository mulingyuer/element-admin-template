/*
 * @Author: mulingyuer
 * @Date: 2026-12-20 15:46:06
 * @LastEditTime: 2026-12-20 16:27:37
 * @LastEditors: mulingyuer
 * @Description: 业务侧响应包装契约（与服务端接口约定一致）
 * @FilePath: \element-admin-template\src\request\types.ts
 * 怎么可能会有bug！！！
 */

/**
 * 服务端统一响应结构。
 * @remarks 仅在请求配置 `unpack: true` 时由 `isBusinessError` 校验 `code === 200`，
 * 并由 `unpacker` 取出 `data` 作为业务数据。
 */
export interface RequestResult<T = any> {
	/** 业务数据载荷，解包开启时作为 `request()` 的最终返回值 */
	data: T;
	/** 提示消息，业务失败时作为错误通知正文 */
	msg: string;
	/** 业务状态码（200 表示成功，其他值视为业务错误） */
	code: number;
}

/*
 * @Author: mulingyuer
 * @Date: 2026-12-20 15:46:06
 * @LastEditTime: 2026-12-20 16:27:37
 * @LastEditors: mulingyuer
 * @Description: 业务侧响应包装契约（与服务端接口约定一致）
 * @FilePath: \element-admin-template\src\request\types.ts
 * 怎么可能会有bug！！！
 */

/** 服务端统一响应结构 */
export interface RequestResult<T = any> {
	data: T;
	/** 提示消息 */
	msg: string;
	/** 业务状态码（200 表示成功） */
	code: number;
}

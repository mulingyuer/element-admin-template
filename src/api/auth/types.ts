/*
 * @Author: mulingyuer
 * @Date: 2025-01-16 10:20:30
 * @LastEditTime: 2026-12-20 17:08:12
 * @LastEditors: mulingyuer
 * @Description: auth请求接口
 * @FilePath: \element-admin-template\src\api\auth\types.ts
 * 怎么可能会有bug！！！
 */

/** 登录参数 */
export interface LoginData {
	/** 账号 */
	account: string;
	/** 密码 */
	password: string;
	/** 验证码 */
	code: string;
	/** 验证码key */
	key: string;
}

/** 登录结果 */
export interface LoginResult {
	/** token */
	token: string;
	/** token 过期时间 ms */
	tokenExpireTime: number;
	/** 刷新token */
	refreshToken: string;
	/** 用户信息 */
	user: {
		/** id */
		id: number;
		/** 昵称 */
		name: string;
	};
}

/** 刷新token参数 */
export interface RefreshTokenData {
	/** 刷新token */
	refreshToken: string;
}

/** 刷新token结果 */
export interface RefreshTokenResult {
	/** token */
	token: string;
	/** token 过期时间 ms */
	tokenExpireTime: number;
	/** 刷新token */
	refreshToken: string;
}

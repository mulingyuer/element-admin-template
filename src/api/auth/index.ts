/*
 * @Author: mulingyuer
 * @Date: 2024-09-27 15:32:20
 * @LastEditTime: 2026-12-20 17:07:44
 * @LastEditors: mulingyuer
 * @Description: auth请求接口
 * @FilePath: \element-admin-template\src\api\auth\index.ts
 * 怎么可能会有bug！！！
 */
import { request } from "@/request";
import type { LoginData, LoginResult, RefreshTokenData, RefreshTokenResult } from "./types";
export type * from "./types";

/** 接口示例：登录 */
export function login(data: LoginData) {
	return request<LoginResult>({
		url: "/auth/login",
		method: "post",
		data
	});
}

/** 接口示例：刷新token */
export function refreshToken(data: RefreshTokenData) {
	return request<RefreshTokenResult>({
		url: "/user/refresh-token",
		method: "POST",
		data
	});
}

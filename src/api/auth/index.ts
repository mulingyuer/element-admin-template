/*
 * @Author: mulingyuer
 * @Date: 2024-09-27 15:32:20
 * @LastEditTime: 2026-12-20 17:57:42
 * @LastEditors: mulingyuer
 * @Description: auth请求接口
 * @FilePath: \element-admin-template\src\api\auth\index.ts
 * 怎么可能会有bug！！！
 */
import { publicRequest } from "@/request";
import type { LoginData, LoginResult, RefreshTokenData, RefreshTokenResult } from "./types";
export type * from "./types";

/** 接口示例：登录 */
export function login(data: LoginData) {
	return publicRequest<LoginResult>({
		url: "/auth/login",
		method: "post",
		data
	});
}

/**
 * 接口示例：刷新 token
 * request 的 tokenRefresh 流程会直接调用刷新接口，而不会调用此方法，以避免循环依赖
 */
export function refreshToken(data: RefreshTokenData) {
	return publicRequest<RefreshTokenResult>({
		url: "/auth/refresh-token",
		method: "POST",
		data
	});
}

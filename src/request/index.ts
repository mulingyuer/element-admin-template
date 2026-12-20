/*
 * @Author: mulingyuer
 * @Date: 2026-12-20 15:46:06
 * @LastEditTime: 2026-12-20 16:27:09
 * @LastEditors: mulingyuer
 * @Description: 请求封装出口
 * @FilePath: \element-admin-template\src\request\index.ts
 * 怎么可能会有bug！！！
 */
export { request, publicRequest, axiosInstance } from "./setup";
export { createRequest } from "./core/create-request";
export * from "./core/error-utils";
export type * from "./core/types";
export type * from "./types";

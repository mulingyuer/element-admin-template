/*
 * @Author: mulingyuer
 * @Date: 2026-06-02 11:23:45
 * @LastEditTime: 2026-12-20 16:16:41
 * @LastEditors: mulingyuer
 * @Description: 通用 token 刷新队列（并发去重）
 * @FilePath: \element-admin-template\src\request\core\token-refresher.ts
 * 怎么可能会有bug！！！
 */

export interface TokenRefresher {
	refresh(): Promise<boolean>;
}

export function createTokenRefresher(doRefresh: () => Promise<boolean>): TokenRefresher {
	let inflight: Promise<boolean> | null = null;

	return {
		refresh() {
			if (inflight) return inflight;
			inflight = doRefresh()
				.catch(() => false)
				.finally(() => {
					inflight = null;
				});
			return inflight;
		}
	};
}

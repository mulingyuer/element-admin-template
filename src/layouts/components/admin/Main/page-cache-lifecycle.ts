import { useAppStore } from "@/stores";
import { clearComponentWrappers, removeComponentWrapper } from "./component-wrapper-cache";

/** 注销指定页面，并在 KeepAlive 更新后删除包装组件定义。 */
export async function invalidatePageCaches(fullPaths: string[]) {
	if (!fullPaths.length) return;

	const targets = [...new Set(fullPaths)];
	const appStore = useAppStore();

	// 必须先修改 include，让 KeepAlive 裁剪旧实例。
	targets.forEach((fullPath) => {
		appStore.removeKeepAlive(fullPath);
	});

	await nextTick();

	// KeepAlive 更新完成后，旧包装定义才可以安全删除。
	targets.forEach((fullPath) => {
		removeComponentWrapper(fullPath);
	});
}

/** 清空当前会话的全部 KeepAlive 实例和包装组件定义。 */
export async function clearPageCaches() {
	const appStore = useAppStore();

	// 先触发 KeepAlive 裁剪，避免会话切换后复用旧实例。
	appStore.setKeepAliveList([]);
	await nextTick();
	clearComponentWrappers();
}

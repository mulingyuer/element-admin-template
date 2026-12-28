import { defineComponent, type Component, type PropType, type VNode } from "vue";

interface WrapperProps {
	// 包装组件只负责渲染 RouterView 提供的当前页面 VNode。
	component: VNode;
}

// 缓存仅存在于模块内部，避免其他模块绕过公开接口修改 Map。
const wrapperMap = new Map<string, Component>();

/** 按完整路由地址创建或读取包装组件定义。 */
export function getComponentWrapper(cacheKey: string): Component {
	const cachedWrapper = wrapperMap.get(cacheKey);
	if (cachedWrapper) return cachedWrapper;

	const wrapper = defineComponent({
		// name 与 keep-alive include 使用的页面标识保持一致。
		name: cacheKey,
		props: {
			component: {
				type: Object as PropType<WrapperProps["component"]>,
				required: true
			}
		},
		setup(props) {
			// 每次读取最新 prop，避免永久捕获首次创建时的 VNode。
			return () => props.component;
		}
	});

	wrapperMap.set(cacheKey, wrapper);
	return wrapper;
}

/** 删除指定路由的包装组件定义，返回 key 是否实际存在。 */
export function removeComponentWrapper(cacheKey: string): boolean {
	return wrapperMap.delete(cacheKey);
}

/** 清空当前模块保存的全部包装组件定义。 */
export function clearComponentWrappers(): void {
	wrapperMap.clear();
}

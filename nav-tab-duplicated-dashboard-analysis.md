# 标签栏出现两个「仪表盘」的原因分析

## 1. 结论

不是 Pinia `addNavTab` 判重失效，也不是本次工具菜单改动引入的问题，而是：

**路由表里同时存在 `/dashboard`（来自文件名）和 `/`（来自页面 `definePage` 的 `alias: ["/"]`），而导航标签按 `route.fullPath` 去重，所以两条别名各生成一个同名同标题的标签。**

实测证据：清空持久化后访问 `/admin/`，标签为 `[仪表盘, 仪表盘]`，对应记录是：

```json
[
	{ "fullPath": "/dashboard", "name": "Dashboard", "title": "仪表盘", "affix": true },
	{ "fullPath": "/", "name": "Dashboard", "title": "仪表盘", "affix": true }
]
```

## 2. 触发链路

入口页在 [src/pages/dashboard/index.vue](src/pages/dashboard/index.vue) 里同时声明了两条路径：

```ts
definePage({
	name: "Dashboard",
	alias: ["/"],
	meta: { title: "仪表盘", affix: true, ... }
});
```

文件路径又自动生成了 `/dashboard`。因此 devtools 中的路由记录为：

```
/dashboard  name=Dashboard  affix=true   ← 文件路径生成
/           name=Dashboard  affix=true   ← alias 生成
```

随后两处代码会把两条路由各加一次：

1. [index.vue](src/layouts/components/admin/NavTab/index.vue) 的 `init()`：遍历 `router.getRoutes()`，筛出 **所有** `meta.affix` 的路由并 `addNavTab` —— 得到 `/dashboard` 一条。
2. 同文件 `watch(route.fullPath, ...)` → `addCurrentRoute()`：把当前路由 `/` 再加一次 —— 得到 `/` 一条。

[src/stores/modules/nav-tab/index.ts](src/stores/modules/nav-tab/index.ts) 的 `addNavTab` 只按 `fullPath` 判断重复：

```ts
const findItem = navTabList.value.find((item) => item.fullPath === data.fullPath);
if (findItem) return;
```

`/dashboard` 与 `/` 的 `fullPath` 不同，所以都能通过校验，形成两个标签。

结论：**bug 的判定键是「路由地址」，但去重键是「语义路由本身」。** 只要别名被写成独立的 affix 路由记录，就会被当成新标签。

## 3. 复现步骤

1. 登录后清空 localStorage 的 `__element-admin-template__:nav-tab`（避免历史数据干扰）。
2. 直接访问 `/admin/dashboard`（或 `/admin/`），等待页面挂载完成。
3. 标签栏出现两个「仪表盘」。

已验证的两种入口都会出现；新开会话首次进入、以及从其他页面返回时同样会累积。

## 4. 与本次工具菜单修复的关系

[nav-tab-tools-state-fix-plan.md](nav-tab-tools-state-fix-plan.md) 的改动只涉及禁用状态的计算（`getNavTabTools` + `closeNavTabs`），不参与标签增删，因此**不会导致该问题**。两个同名标签只是让「关闭左侧 / 关闭右侧 / 关闭其他」的停用/显示在不同标签上看起来更明显。

## 5. 建议修复方向

三选一即可，推荐顺序如下：

- **A. 初始化时跳过别名记录（最小改动）**：`init()` 只收录首次出现的 affix 路由。由于两个记录的 `name` 相同，可按 `name` 去重，与 `addNavTab` 按 `fullPath` 判重的现有行为互不冲突，也不影响普通标签。
- **B. `addNavTab` 增加语义去重**：先按 `fullPath` 判重，再按 `name` 兜底一次（同一命名路由只保留一个标签）。改动面稍大，但能覆盖「先访问 `/`，后访问 `/dashboard`」这类运行中切换场景。
- **C. 统一路由来源二选一**：去掉页面里的 `alias: ["/"]`（或改用文件名路径作为唯一入口），从源头消除双记录。风险最低但有模板路由既有约定约束，需确认项目其他地方是否依赖 `/` 直达。

补充建议：若采用 A/B，还需同步考虑 `router.currentRoute.value.fullPath` 与 `route.resolve(...).meta.keepAlive` 的取值一致性，确认别名切换后 keep-alive 注册与失效仍指向同一物理记录。

## 6. 附：验证环境信息

- 本地开发服务：`pnpm dev`，`http://localhost:5173/admin`
- 浏览器内读取到的路由记录包含 `/dashboard` 与 `/` 两条 `name=Dashboard`，且 layouts 插件另注入了形如 `{ path: '/dashboard', meta: { isLayout: true } }` 的布局占位记录（两个标签的来源与它无关）。
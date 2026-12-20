# Request 请求模块

本模块基于 `axios` 与 `axios-retry` 封装，提供了统一的请求发送、响应解包、业务错误判定、失败自动重试、401 自动刷新 Token 以及统一错误通知等功能。

---

## 目录结构

```
src/request/
├── index.ts              # 统一导出入口
├── setup.ts              # 项目装配层（高内聚业务逻辑，注入项目依赖）
├── axios.d.ts            # AxiosRequestConfig 自定义字段类型扩展与说明
├── types.ts              # 业务响应结构定义
└── core/                 # 核心请求机制（与具体业务解耦）
    ├── create-request.ts # 请求客户端工厂函数
    ├── error-utils.ts    # 错误判定与处理工具函数
    ├── token-refresher.ts# 并发 Token 刷新去重队列
    └── types.ts          # 核心类型定义（各配置与回调的 JSDoc 说明）
```

> 提示：`createRequest` 的配置项、回调参数与触发时机均已写入公共类型的 JSDoc，直接在编辑器中悬停对应属性即可查看。

---

## 核心设计原则

1. **核心与业务解耦**：`core/` 目录下的代码为纯净的通用请求机制，不依赖任何 Vue、Pinia、Router 或具体业务 UI。
2. **高内聚装配层**：`setup.ts` 负责将项目级依赖（如 `useUserStore`、`useAuth`、`router`、`useToast`）注入到核心机制中。
3. **懒解析依赖**：在 `setup.ts` 中，所有项目级依赖均通过**回调函数**在运行时懒解析，规避了模块加载期的循环依赖与初始化顺序问题。

---

## 核心流程图

### 1. 请求与响应拦截生命周期

```mermaid
sequenceDiagram
    autonumber
    participant Caller as 调用方
    participant Client as Request 客户端
    participant Interceptor as 拦截器
    participant Server as 业务服务器

    Caller->>Client: request(config)
    Client->>Interceptor: 请求拦截器 (注入 Bearer Token)
    Interceptor->>Server: 发送 HTTP 请求
    Server-->>Interceptor: 返回 HTTP 响应

    alt 响应成功 (2xx)
        opt 已注入 isBusinessError 与 notify 且 showErrorMessage !== false
            Interceptor->>Interceptor: 业务错误判定 (isBusinessError)
        end
        alt 业务成功或未执行业务错误判定
            Interceptor-->>Client: 返回响应
            Client->>Client: unpack === true 且已注入 unpacker 时解包 (unpacker)
            Client-->>Caller: 返回业务数据或 response.data
        else 业务失败 (ok === false)
            Interceptor->>Interceptor: 触发业务错误通知 (notify, kind=business)
            Interceptor-->>Caller: Reject(Error)
        end
    else 响应失败 (非 2xx)
        Interceptor->>Interceptor: 错误拦截器处理
        Note over Interceptor: 详见下方 401 与重试流程
    end
```

### 2. 401 自动刷新 Token 流程

当请求返回 `401 Unauthorized` 状态码，且客户端已配置 `tokenRefresh`、请求未设置 `skipTokenRefresh: true` 时，模块会尝试刷新 Token 并无感重发原请求。

```mermaid
graph TD
    A[收到 401 错误] --> B{已配置 tokenRefresh 且<br/>skipTokenRefresh !== true?}
    B -- 否 --> C[调用 handleUnauthorized<br/>refreshFailed = false]
    B -- 是 --> D[进入 TokenRefresher 刷新队列]

    D --> E{当前是否有刷新请求在进行?}
    E -- 是 --> F[复用已有的刷新 Promise]
    E -- 否 --> G[发起刷新 Token 请求]

    F & G --> H{刷新是否成功?}
    H -- 是 --> I[重发原请求<br/>skipTokenRefresh = true，仅原请求带 Authorization 时<br/>设置 _forceBearerAuth 覆盖旧 Token]
    I --> J[重发成功则正常返回]

    H -- 否 --> L[调用 handleUnauthorized<br/>refreshFailed = true]

    C & L --> M[触发 onUnauthorized 回调]
    M --> N[showErrorMessage !== false 时通知"授权失效"]
    N --> O[由业务层 onUnauthorized 处理退登与跳转]
```

### 3. 失败自动重试与错误通知

```mermaid
graph TD
    A[响应拦截器收到错误] --> B{是否可重试错误?<br/>enableRetry === true 且为网络/幂等错误}
    B -- 是 --> C[静默 Reject, 由 axios-retry 调度重试]
    C --> D{达到最大重试次数?}
    D -- 是 --> E[调用 onMaxRetryTimesExceeded<br/>默认通过 notify 弹出"请求失败"通知]
    B -- 否 --> F{状态码 401?}

    F -- 是 --> G[进入 401 刷新 / 未授权流程]
    F -- 否 --> H{shouldShowErrorMessage?<br/>showErrorMessage !== false，取消请求除外}

    H -- 是 --> I[弹出"网络错误"通知 kind=http]
    H -- 否 --> J[静默 Reject]
```

---

## 配置说明

配置分为两层：

- **工厂级配置**：调用 `createRequest(options)` 时传入，决定实例默认行为与全局回调，由 `setup.ts` 统一装配。
- **请求级配置**：调用 `request(config)` / `instance.request(config)` 时传入的标准 `AxiosRequestConfig`，可覆盖工厂级 `defaults` 中的同名字段，也可使用下表列出的自定义字段。

### 1. 工厂级配置（`CreateRequestOptions`）

| 配置项            | 类型                   | 默认值 / 必填                                      | 说明                                                               |
| :---------------- | :--------------------- | :------------------------------------------------- | :----------------------------------------------------------------- |
| `defaults`        | `AxiosRequestConfig`   | 可选                                               | 传给 `axios.create()` 的实例默认配置，单次请求可覆盖同名字段       |
| `getAuthToken`    | `AuthTokenGetter`      | `defaults.bearerAuth: true` 时必填                 | 返回当前 Token；空值表示不注入 `Authorization`，缺失时创建阶段抛错 |
| `retry`           | `RetryConfig`          | `retries: 3`、`retryDelay: n * 800`                | 与默认重试配置按属性浅合并；`enableRetry` 决定请求是否真正参与重试 |
| `notify`          | `NotifyFn`             | 可选                                               | 错误通知入口；未注入时不发送通知，且 `isBusinessError` 不会被调用  |
| `getErrorMessage` | `ErrorMessageGetter`   | 取消取原因、Error 取 `message`、其他返回"未知错误" | 将未知错误转换为通知正文                                           |
| `unpacker`        | `Unpacker`             | 可选                                               | 仅单次请求 `unpack: true` 时调用，返回业务数据                     |
| `isBusinessError` | `BusinessErrorChecker` | 可选                                               | 响应成功时判定业务状态；返回 `ok: false` 会通知并拒绝请求          |
| `onUnauthorized`  | `OnUnauthorized`       | 可选                                               | 401 跳过刷新或刷新失败时调用，`refreshFailed` 标识是否刷新失败     |
| `tokenRefresh`    | `TokenRefreshConfig`   | 可选                                               | 配置后才启用 401 自动刷新；未配置时 401 直接进入 `onUnauthorized`  |

### 2. 请求级配置（`AxiosRequestConfig` 自定义字段）

以下字段由 `src/request/axios.d.ts` 扩展，`setup.ts` 在 `defaults` 中设置了项目默认值，均可在单次请求中覆盖：

| 配置项                   | 类型      | 核心默认       | 项目 `setup.ts` 默认 | 说明                                                                                 |
| :----------------------- | :-------- | :------------- | :------------------- | :----------------------------------------------------------------------------------- |
| `unpack`                 | `boolean` | `false`        | `true`               | 为 `true` 且已注入 `unpacker` 时解包并返回业务数据，否则返回 `response.data`         |
| `bearerAuth`             | `boolean` | `false`        | `true`               | 为 `true` 时注入 `Authorization: Bearer <token>`，已有手工 `Authorization` 时保留    |
| `enableRetry`            | `boolean` | `false`        | `true`               | 为 `true` 且发生网络/幂等错误时参与重试                                              |
| `showErrorMessage`       | `boolean` | 通知（`true`） | 通知（`true`）       | 设为 `false` 时不弹错误通知，同时跳过 `isBusinessError` 判定，优先级高于取消通知开关 |
| `showCancelErrorMessage` | `boolean` | `false`        | `false`              | 取消请求时是否通知；仅在 `showErrorMessage !== false` 时生效                         |
| `skipTokenRefresh`       | `boolean` | `false`        | `false`              | 401 时跳过自动刷新，但仍执行 `onUnauthorized` 与"授权失效"通知                       |
| `_forceBearerAuth`       | `boolean` | —              | —                    | 内部字段，仅刷新后重发原请求时使用，业务代码不应设置                                 |

### 3. 使用示例

最小可用配置（不开启鉴权、不解包、不通知、不重试）：

```ts
import { createRequest } from "@/request";

const client = createRequest({
	defaults: { baseURL: "/api", timeout: 15000 }
});

const data = await client.request({ url: "/user/info" });
```

默认开启 Bearer 鉴权（`defaults.bearerAuth: true` 时必须提供 `getAuthToken`，否则产生类型错误并在运行时抛错）：

```ts
const client = createRequest({
	defaults: { baseURL: "/api", bearerAuth: true },
	getAuthToken: () => getStoredToken()
});
```

完整业务配置：

```ts
const client = createRequest({
	defaults: {
		baseURL: "/api",
		timeout: 15000,
		unpack: true,
		bearerAuth: true,
		enableRetry: true
	},
	getAuthToken: () => getStoredToken(),
	notify: ({ title, message }) => showNotification(title, message),
	getErrorMessage: (error) => (error instanceof Error ? error.message : "未知错误"),
	isBusinessError: (response) => {
		if (response.config.unpack !== true) return { ok: true };
		const { code, msg } = response.data;
		return code === 200 ? { ok: true } : { ok: false, message: msg || "系统处理失败" };
	},
	unpacker: (response) => response.data.data,
	onUnauthorized: (_error, refreshFailed) => {
		redirectToLogin(refreshFailed ? "登录已过期" : "请先登录");
	},
	tokenRefresh: {
		doRefresh: async () => {
			try {
				await refreshAndStoreToken();
				return true;
			} catch {
				return false;
			}
		}
	}
});
```

单次请求覆盖默认配置与禁用各流程：

```ts
// 覆盖默认值：不注入 Token、不重试、不解包
await client.request({
	url: "/public/data",
	bearerAuth: false,
	enableRetry: false,
	unpack: false
});

// 禁用错误通知，同时跳过业务错误判定
await client.request({ url: "/silent", showErrorMessage: false });

// 跳过 401 自动刷新（仍会触发 onUnauthorized 与"授权失效"通知）
await client.request({ url: "/user/refresh-token", method: "POST", skipTokenRefresh: true });
```

> 401 自动刷新依赖关系：必须同时满足「`createRequest` 配置了 `tokenRefresh`」与「请求未设置 `skipTokenRefresh: true`」。刷新成功后会用新 Token 重发一次原请求；刷新失败或未进入刷新流程时，都会调用 `onUnauthorized`（`refreshFailed` 分别为 `true` / `false`）。

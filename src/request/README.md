# Request 请求模块

本模块基于 `axios` 与 `axios-retry` 封装，提供了统一的请求发送、响应解包、业务错误判定、失败自动重试、401 自动刷新 Token 以及统一错误通知等功能。

---

## 目录结构

```
src/request/
├── index.ts              # 统一导出入口
├── setup.ts              # 项目装配层（高内聚业务逻辑，注入项目依赖）
├── types.ts              # 业务响应结构定义
└── core/                 # 核心请求机制（与具体业务解耦）
    ├── create-request.ts # 请求客户端工厂函数
    ├── error-utils.ts    # 错误判定与处理工具函数
    ├── token-refresher.ts# 并发 Token 刷新去重队列
    └── types.ts          # 核心类型定义
```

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
        Interceptor->>Interceptor: 业务错误判定 (isBusinessError)
        alt 业务成功 (code === 200)
            Interceptor-->>Client: 返回响应
            Client->>Client: 响应解包 (unpacker)
            Client-->>Caller: 返回业务数据 (T)
        else 业务失败 (code !== 200)
            Interceptor->>Interceptor: 触发业务错误通知 (notify)
            Interceptor-->>Caller: Reject(Error)
        end
    else 响应失败 (非 2xx)
        Interceptor->>Interceptor: 错误拦截器处理
        Note over Interceptor: 详见下方 401 与重试流程
    end
```

### 2. 401 自动刷新 Token 流程

当请求返回 `401 Unauthorized` 状态码时，模块会自动尝试刷新 Token 并无感重发原请求。

```mermaid
graph TD
    A[收到 401 错误] --> B{是否启用刷新且未跳过?<br/>skipTokenRefresh !== true}
    B -- 否 --> C[调用 handleUnauthorized<br/>refreshFailed = false]
    B -- 是 --> D[进入 TokenRefresher 刷新队列]

    D --> E{当前是否有刷新请求在进行?}
    E -- 是 --> F[复用已有的刷新 Promise]
    E -- 否 --> G[发起刷新 Token 请求]

    F & G --> H{刷新是否成功?}
    H -- 是 --> I[更新本地 Token 缓存]
    I --> J[强制覆盖 Authorization 头部]
    J --> K[重新发起原请求]

    H -- 否 --> L[调用 handleUnauthorized<br/>refreshFailed = true]

    C & L --> M[触发 onUnauthorized 回调]
    M --> N[清除本地 Token 并重定向至登录页]
```

### 3. 失败自动重试与错误通知

```mermaid
graph TD
    A[请求发生错误] --> B{是否是重试中间错误?<br/>isRetryError}
    B -- 是 --> C[静默吞掉错误, 等待下一次重试]
    B -- 否 --> D{是否达到最大重试次数?}

    D -- 是 --> E[触发 onMaxRetryTimesExceeded]
    E --> F[弹出"请求失败"通知]

    D -- 否 --> G{是否满足重试条件?<br/>isRetryableError}
    G -- 是 --> H[延迟重试]
    G -- 否 --> I{是否应显示错误通知?<br/>shouldShowErrorMessage}

    I -- 是 --> J[弹出"网络错误"或"授权失效"通知]
    I -- 否 --> K[静默 Reject]
```

---

## 关键配置项说明

在发起请求时，可通过 `AxiosRequestConfig` 传入以下自定义配置：

| 配置项             | 类型      | 默认值  | 说明                                                    |
| :----------------- | :-------- | :------ | :------------------------------------------------------ |
| `unpack`           | `boolean` | `true`  | 是否自动解包，为 `true` 时直接返回 `response.data.data` |
| `bearerAuth`       | `boolean` | `true`  | 是否自动注入 `Authorization: Bearer <token>`            |
| `enableRetry`      | `boolean` | `true`  | 是否在网络错误或幂等请求失败时启用自动重试              |
| `showErrorMessage` | `boolean` | `true`  | 发生错误时是否弹出全局 Toast 提示                       |
| `skipTokenRefresh` | `boolean` | `false` | 发生 401 时是否跳过自动刷新 Token 流程                  |

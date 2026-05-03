# 前端 API 地址改造说明

## 为什么要改

本地开发时，前端跑在：

```txt
http://localhost:5173
```

后端跑在：

```txt
http://localhost:3000
```

代码里写：

```js
fetch('/api/ai/chat')
```

浏览器其实会先请求：

```txt
http://localhost:5173/api/ai/chat
```

本地能成功，是因为 `vite.config.js` 里的 proxy 把 `/api` 转发到了后端：

```txt
http://localhost:3000
```

但是这个 proxy **只在 `npm run dev` 本地开发时生效**。部署到 Vercel 后不会自动生效。

上线后前端在：

```txt
https://forkcast.win
```

后端在：

```txt
https://api.forkcast.win
```

所以线上请求必须明确打到：

```txt
https://api.forkcast.win/api/...
```

不要继续依赖 `/api` 相对路径。

## 推荐方案

统一用一个前端环境变量：

```txt
VITE_API_BASE_URL
```

本地：

```txt
VITE_API_BASE_URL=http://localhost:3000
```

线上：

```txt
VITE_API_BASE_URL=https://api.forkcast.win
```

## 要改的文件

```txt
Frontend/src/services/authApi.js
Frontend/src/services/chatApi.js
Frontend/src/services/menuApi.js
```

## 新增 helper

新建：

```txt
Frontend/src/services/apiBase.js
```

内容：

```js
const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL || '';

export const API_BASE_URL = rawApiBaseUrl.replace(/\/$/, '');

export const apiUrl = (path) => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
};
```

## 具体怎么改

### `authApi.js`

删掉：

```js
const API_BASE_URL = 'http://localhost:3000';
```

加：

```js
import { apiUrl } from './apiBase';
```

把：

```js
fetch(`${API_BASE_URL}/api/auth/login`, ...)
```

改成：

```js
fetch(apiUrl('/api/auth/login'), ...)
```

其他 auth 接口同样改：

```txt
/api/auth/google
/api/auth/send-code
/api/auth/verify-code
```

### `chatApi.js`

加：

```js
import { apiUrl } from './apiBase';
```

把：

```js
fetch('/api/ai/chat', ...)
fetch('/api/ai/title', ...)
```

改成：

```js
fetch(apiUrl('/api/ai/chat'), ...)
fetch(apiUrl('/api/ai/title'), ...)
```

### `menuApi.js`

加：

```js
import { apiUrl } from './apiBase';
```

把所有 `fetch('/api/...')` 或 `fetch(\`/api/...\`)` 改成：

```js
fetch(apiUrl('/api/...'), ...)
```

带 query 的也一样：

```js
fetch(apiUrl(`/api/menus/homepage/offers?${query.toString()}`), ...)
```

## 本地配置

新建本地文件：

```txt
Frontend/.env.local
```

内容：

```txt
VITE_API_BASE_URL=http://localhost:3000
```

改完后重启前端：

```bash
npm run dev
```

## Vercel 配置

Vercel 前端项目里加环境变量：

```txt
VITE_API_BASE_URL=https://api.forkcast.win
```

加完后重新部署前端。

## Render 配置

Render 后端的 `CLIENT_ORIGIN` 填前端域名：

```txt
CLIENT_ORIGIN=https://forkcast.win
```

如果还用 `www`：

```txt
CORS_ORIGINS=https://www.forkcast.win
```

注意：这里填的是前端域名，不是 `https://api.forkcast.win`。


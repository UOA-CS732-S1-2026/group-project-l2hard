# 后端 API 测试实施总结

本次工作按照 `backend-api-testing-guide.md` 的方案，为后端新增了一套独立的 API 自动化测试。

AI/RAG 测试是队友负责的部分，本次没有修改 `Backend/tests/integration` 目录，也没有改动 `vitest.integration.config.js`。

## 1. 本次完成的工作

### 1.1 安装 API 测试依赖

新增开发依赖：

```json
{
  "mongodb-memory-server": "^11.1.0",
  "supertest": "^7.2.2"
}
```

相关文件：

```txt
Backend/package.json
Backend/package-lock.json
```

用途：

```txt
Supertest
```

用于模拟 HTTP 请求，测试 Express API。

```txt
MongoDB Memory Server
```

用于在测试期间启动临时 MongoDB，避免污染真实数据库。

### 1.2 拆分后端入口

修改：

```txt
Backend/src/app.js
```

现在 `app.js` 只负责：

```txt
创建 Express app
注册中间件
注册 /api 路由
导出 app
```

新增：

```txt
Backend/src/server.js
```

现在 `server.js` 负责：

```txt
连接 MongoDB
启动 app.listen()
输出服务启动日志
```

这样 Supertest 可以直接导入 `app` 做接口测试，而不会在测试时自动启动真实服务器端口。

### 1.3 更新启动脚本和新增 API 测试脚本

修改：

```txt
Backend/package.json
```

启动脚本从：

```json
"start": "node src/app.js",
"dev": "node src/app.js"
```

改为：

```json
"start": "node src/server.js",
"dev": "node src/server.js"
```

新增 API 测试脚本：

```json
"test:api": "vitest run --config vitest.api.config.js",
"test:api:watch": "vitest --config vitest.api.config.js"
```

原有 AI 测试脚本保留：

```json
"test:ai:real": "vitest run --config vitest.integration.config.js",
"test:ai:real:watch": "vitest --config vitest.integration.config.js"
```

### 1.4 新增 API 测试配置

新增：

```txt
Backend/vitest.api.config.js
```

配置重点：

```js
include: ['tests/api/**/*.test.js']
environment: 'node'
setupFiles: ['./tests/api/helpers/testSetup.js']
fileParallelism: false
maxWorkers: 1
```

这保证 API 测试只运行 `tests/api` 目录，不会混入 AI/RAG 测试。

### 1.5 新增测试 helper

新增目录：

```txt
Backend/tests/api/helpers/
```

新增文件：

```txt
Backend/tests/api/helpers/testSetup.js
Backend/tests/api/helpers/memoryDb.js
Backend/tests/api/helpers/fixtures.js
Backend/tests/api/helpers/auth.js
```

各文件作用：

```txt
testSetup.js
```

设置测试环境变量，例如 `NODE_ENV`、`JWT_SECRET`、`DEV_BYPASS_EMAIL`。

```txt
memoryDb.js
```

启动、清理、关闭 MongoDB Memory Server。

```txt
fixtures.js
```

创建测试餐厅、菜单、用户数据。

```txt
auth.js
```

为测试用户生成 JWT，并生成 Authorization header。

### 1.6 新增 API 测试文件

新增目录：

```txt
Backend/tests/api/
```

新增测试文件：

```txt
Backend/tests/api/smoke.api.test.js
Backend/tests/api/restaurants.api.test.js
Backend/tests/api/menus.api.test.js
Backend/tests/api/auth.api.test.js
Backend/tests/api/profile.api.test.js
Backend/tests/api/favorites.api.test.js
```

## 2. 测试覆盖范围

### 2.1 Smoke test

覆盖：

```txt
GET /api/test
```

验证 API router 是否正常挂载。

### 2.2 Restaurants API

覆盖：

```txt
GET /api/restaurants
GET /api/restaurants?priceRange=low
GET /api/restaurants?cuisineType=japanese
GET /api/restaurants/search/query?q=sushi
GET /api/restaurants/search/query
GET /api/restaurants/:id
GET /api/restaurants/:id/menus
POST /api/restaurants
PUT /api/restaurants/:id
DELETE /api/restaurants/:id
```

包含正常场景和异常场景：

```txt
获取全部餐厅
按价格筛选
按菜系筛选
搜索餐厅
缺少搜索参数返回 400
无效 id 返回 400
不存在资源返回 404
创建餐厅
创建重复餐厅返回 409
更新餐厅
删除餐厅并级联删除菜单
```

### 2.3 Menus API

覆盖：

```txt
GET /api/menus
GET /api/menus?restaurantId=...
GET /api/menus?category=...
GET /api/menus?minPrice=...&maxPrice=...
GET /api/menus/search/query?q=...
GET /api/menus/:id
POST /api/menus
PUT /api/menus/:id
DELETE /api/menus/:id
GET /api/menus/stats/categories
```

包含正常场景和异常场景：

```txt
获取全部菜单
按餐厅筛选
按分类筛选
按价格范围筛选
搜索菜单
缺少搜索参数返回 400
无效 id 返回 400
不存在资源返回 404
创建菜单
缺少必填字段返回 400
餐厅不存在返回 404
负价格返回 400
更新菜单
删除菜单
分类统计
```

### 2.4 Auth API

覆盖：

```txt
POST /api/auth/login
GET /api/users/me
```

包含：

```txt
正确邮箱密码登录成功
缺少登录字段返回 400
密码错误返回 401
无 token 访问 /api/users/me 返回 401
有效 token 返回当前用户
无效 token 返回 401
```

### 2.5 Profile API

覆盖：

```txt
GET /api/profile
PUT /api/profile
```

包含：

```txt
无 token 返回 401
首次访问自动创建默认 profile
更新用户偏好
preferredCuisine 不是数组返回 400
favoriteFoodCategories 不是数组返回 400
负预算触发校验返回 400
```

### 2.6 Favorites API

覆盖：

```txt
POST /api/favorites
GET /api/favorites
DELETE /api/favorites/:restaurantId
```

包含：

```txt
无 token 返回 401
添加收藏成功
缺少 restaurantId 返回 400
restaurantId 格式错误返回 400
餐厅不存在返回 404
重复收藏返回 409
获取当前用户收藏列表
取消收藏成功
取消不存在收藏返回 404
```

## 3. 测试结果

运行命令：

```bash
cd Backend
npm run test:api
```

运行结果：

```txt
Test Files  6 passed (6)
Tests       53 passed (53)
```

说明：

```txt
API 测试配置可用
Supertest 可以正常请求 Express app
MongoDB Memory Server 可以正常启动和隔离数据
新增 API 测试全部通过
```

## 4. 注意事项

测试运行时出现了 Mongoose warning：

```txt
Duplicate schema index on {"userId":1} for model "UserProfile"
```

原因是 `UserProfile` model 里同时存在字段级 `unique: true` 和 `schema.index({ userId: 1 }, { unique: true })`。

这不是本次测试失败原因，API 测试已经全部通过。后续如果想消除 warning，可以在 `UserProfile.model.js` 中保留一种唯一索引定义即可。

测试运行时还出现了 Mongoose 对 `new` option 的 deprecation warning：

```txt
the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated
```

这来自当前 Mongoose 版本的提示，不影响本次测试结果。后续可以把相关更新操作里的 `{ new: true }` 调整为 `{ returnDocument: 'after' }`。

## 5. 本次未做的事情

本次没有做：

```txt
没有修改 Backend/tests/integration/
没有修改 vitest.integration.config.js
没有运行 AI/RAG 测试
没有测试 /api/ai 或 /api/rag
没有统一所有 controller 的响应格式
```

这些都保留给原有负责人或后续任务处理。

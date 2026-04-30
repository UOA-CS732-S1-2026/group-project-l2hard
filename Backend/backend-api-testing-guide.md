# 后端 API 测试搭建指南

这份文档面向刚开始接触自动化测试的后端开发者，目标是给当前 `Backend` 项目新增一套普通后端 API 测试。

当前项目已经有一套 AI/RAG integration test：

```txt
Backend/
  tests/
    integration/
      ai.behavior.integration.test.js
      ai.data-accuracy.integration.test.js
      ai.query-understanding.integration.test.js
      ...
```

这套测试主要验证 AI/RAG 逻辑，不建议和普通 API 测试混在一起。

本文建议新增一套独立目录：

```txt
Backend/
  tests/
    api/
      helpers/
        memoryDb.js
        fixtures.js
        auth.js
      smoke.api.test.js
      restaurants.api.test.js
      menus.api.test.js
      auth.api.test.js
      profile.api.test.js
      favorites.api.test.js
```

## 1. 测试工具分别负责什么

本项目后端 API 测试建议使用：

```txt
Vitest
```

测试运行器。负责找到 `.test.js` 文件并执行测试。

```txt
Supertest
```

模拟 HTTP 请求。可以像 Postman 一样请求 Express 接口。

```txt
MongoDB Memory Server
```

测试期间启动一个临时 MongoDB。数据只存在测试过程中，不会污染真实数据库。

对应关系如下：

```txt
手动测试方式                  自动化测试方式
--------------------------------------------------
打开后端服务器                import app
Postman 发送请求              Supertest 发送请求
手动看 HTTP 状态码             expect(response.status).toBe(...)
手动看返回 JSON                expect(response.body...).toBe(...)
手动检查数据库                 直接查询 Mongoose Model
手动清理数据库                 beforeEach 自动清理
```

## 2. 安装依赖

进入后端目录：

```bash
cd Backend
```

安装测试依赖：

```bash
npm install -D supertest mongodb-memory-server
```

当前项目已经安装了 Vitest，所以不需要重复安装：

```json
"vitest": "^4.1.4"
```

如果以后新环境没有 Vitest，可以安装：

```bash
npm install -D vitest @vitest/coverage-v8
```

## 3. 调整后端入口，让它适合测试

当前 `src/app.js` 会直接连接数据库并启动服务器：

```js
bootstrap();
```

这对 Supertest 不太友好。因为测试里只想导入 Express `app`，不想真的占用端口。

建议拆成两个文件：

```txt
Backend/
  src/
    app.js
    server.js
```

### 3.1 修改 `src/app.js`

`app.js` 只负责创建 Express 应用、注册中间件和路由，最后导出 `app`。

示例结构：

```js
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import "./models/index.js";
import apiRouter from "./routes/api.js";

dotenv.config();

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: "http://localhost:5173", credentials: true }));

app.get("/", (req, res) => {
  res.send("Backend is running");
});

app.use("/api", apiRouter);

export default app;
```

注意：这里不要调用 `app.listen()`。

### 3.2 新增 `src/server.js`

`server.js` 负责真实运行后端服务。

```js
import app from "./app.js";
import connectDB from "./config/db.js";

const port = process.env.PORT || 3000;

const bootstrap = async () => {
  const isDatabaseConnected = await connectDB();

  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);

    if (!isDatabaseConnected) {
      console.warn(
        "MongoDB is unavailable. DB-backed routes may fail until the connection is restored."
      );
    }
  });
};

bootstrap();
```

### 3.3 修改 `package.json`

把启动脚本从 `src/app.js` 改成 `src/server.js`：

```json
{
  "scripts": {
    "start": "node src/server.js",
    "dev": "node src/server.js"
  }
}
```

这样：

- 正常开发：运行 `npm run dev`
- 测试时：Supertest 直接 `import app from "../../src/app.js"`

## 4. 新增 API 测试配置

建议新增文件：

```txt
Backend/vitest.api.config.js
```

内容：

```js
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "backend-api",
    include: ["tests/api/**/*.test.js"],
    environment: "node",
    globals: true,
    setupFiles: ["./tests/api/helpers/testSetup.js"],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
    maxWorkers: 1,
    minWorkers: 1
  }
});
```

这里的关键配置：

```js
include: ["tests/api/**/*.test.js"]
```

表示只运行 `tests/api` 下面的 API 测试。

```js
environment: "node"
```

表示测试运行在 Node 环境，而不是浏览器环境。

```js
fileParallelism: false
```

先关闭测试文件并行。因为多个测试文件共用 Mongoose 连接和内存数据库时，并行容易导致数据互相影响。初学阶段建议先保持串行。

## 5. 修改 `package.json` 测试脚本

在 `Backend/package.json` 的 `scripts` 里新增：

```json
{
  "scripts": {
    "test:api": "vitest run --config vitest.api.config.js",
    "test:api:watch": "vitest --config vitest.api.config.js"
  }
}
```

保留原有 AI/RAG 测试脚本：

```json
{
  "scripts": {
    "test:ai:real": "vitest run --config vitest.integration.config.js",
    "test:ai:real:watch": "vitest --config vitest.integration.config.js"
  }
}
```

以后运行普通 API 测试：

```bash
npm run test:api
```

运行 AI/RAG 测试：

```bash
npm run test:ai:real
```

## 6. 创建测试目录

创建目录：

```txt
Backend/
  tests/
    api/
      helpers/
```

推荐最终结构：

```txt
Backend/
  tests/
    api/
      helpers/
        testSetup.js
        memoryDb.js
        fixtures.js
        auth.js
      smoke.api.test.js
      restaurants.api.test.js
      menus.api.test.js
      auth.api.test.js
      profile.api.test.js
      favorites.api.test.js
```

## 7. 创建测试环境初始化文件

新增：

```txt
Backend/tests/api/helpers/testSetup.js
```

内容：

```js
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret";
process.env.DEV_BYPASS_EMAIL = "true";
```

作用：

- 设置测试环境
- 固定 JWT 密钥，方便测试里生成 token
- 开启邮件绕过，避免测试时真的发邮件

## 8. 创建 MongoDB Memory Server helper

新增：

```txt
Backend/tests/api/helpers/memoryDb.js
```

内容：

```js
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongoServer;

export const connectMemoryDb = async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();

  await mongoose.connect(uri, {
    autoIndex: true
  });
};

export const clearMemoryDb = async () => {
  const collections = mongoose.connection.collections;

  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
};

export const disconnectMemoryDb = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  if (mongoServer) {
    await mongoServer.stop();
  }
};
```

在测试文件里通常这样使用：

```js
beforeAll(async () => {
  await connectMemoryDb();
});

beforeEach(async () => {
  await clearMemoryDb();
});

afterAll(async () => {
  await disconnectMemoryDb();
});
```

含义：

```txt
beforeAll
```

所有测试开始前，只执行一次。适合连接数据库。

```txt
beforeEach
```

每个测试用例开始前执行。适合清空数据库，保证测试互相独立。

```txt
afterAll
```

所有测试结束后执行。适合断开数据库连接、关闭 Memory Server。

## 9. 创建测试数据 helper

新增：

```txt
Backend/tests/api/helpers/fixtures.js
```

内容：

```js
import Restaurant from "../../../src/models/Restaurant.model.js";
import Menu from "../../../src/models/Menu.model.js";
import User from "../../../src/models/User.model.js";

export const buildRestaurantPayload = (overrides = {}) => ({
  name: "Test Sushi House",
  location: {
    address: "1 Test Street",
    geo: {
      type: "Point",
      coordinates: [174.7633, -36.8485]
    },
    distanceFromCampus: 0.5,
    googleMapsUrl: "https://maps.google.com/test"
  },
  cuisineTypes: ["japanese", "asian"],
  priceRange: "low",
  rating: 4.5,
  isCampusVendor: true,
  isAvailable: true,
  ...overrides
});

export const createTestRestaurant = async (overrides = {}) => {
  return Restaurant.create(buildRestaurantPayload(overrides));
};

export const buildMenuPayload = (restaurantId, overrides = {}) => ({
  restaurantId,
  name: "Chicken Sushi",
  category: "sushi",
  price: 12,
  rating: 4.2,
  isAvailable: true,
  ...overrides
});

export const createTestMenu = async (restaurantId, overrides = {}) => {
  return Menu.create(buildMenuPayload(restaurantId, overrides));
};

export const createTestUser = async (overrides = {}) => {
  return User.create({
    username: "testuser",
    email: "test@example.com",
    password: "password123",
    role: "user",
    ...overrides
  });
};
```

作用：

- 避免每个测试文件重复写一大段测试数据
- 让测试文件只关注行为本身
- 每个测试可以通过 `overrides` 改某几个字段

例如：

```js
await createTestRestaurant({
  name: "Burger Bar",
  cuisineTypes: ["western"],
  priceRange: "medium"
});
```

## 10. 创建认证 helper

新增：

```txt
Backend/tests/api/helpers/auth.js
```

内容：

```js
import jwt from "jsonwebtoken";

export const createTokenForUser = (user) => {
  return jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET || "test_jwt_secret",
    { expiresIn: "1h" }
  );
};

export const authHeader = (token) => ({
  Authorization: `Bearer ${token}`
});
```

使用方式：

```js
const user = await createTestUser();
const token = createTokenForUser(user);

const response = await request(app)
  .get("/api/profile")
  .set(authHeader(token));
```

## 11. 写第一个 smoke test

新增：

```txt
Backend/tests/api/smoke.api.test.js
```

内容：

```js
import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "../../src/app.js";

describe("GET /api/test", () => {
  it("should return backend test message", async () => {
    const response = await request(app).get("/api/test");

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Hello from backend API");
  });
});
```

这个测试不需要数据库，适合作为第一个测试。

运行：

```bash
npm run test:api
```

如果这个测试通过，说明：

- Vitest 配置正常
- Supertest 可以导入 `app`
- Express 路由挂载正常

## 12. 写餐厅 API 测试

新增：

```txt
Backend/tests/api/restaurants.api.test.js
```

示例：

```js
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it
} from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../../src/app.js";
import Menu from "../../src/models/Menu.model.js";
import {
  clearMemoryDb,
  connectMemoryDb,
  disconnectMemoryDb
} from "./helpers/memoryDb.js";
import { createTestMenu, createTestRestaurant } from "./helpers/fixtures.js";

describe("Restaurants API", () => {
  beforeAll(async () => {
    await connectMemoryDb();
  });

  beforeEach(async () => {
    await clearMemoryDb();
  });

  afterAll(async () => {
    await disconnectMemoryDb();
  });

  it("should return all restaurants", async () => {
    await createTestRestaurant({ name: "Sushi House" });
    await createTestRestaurant({
      name: "Burger Bar",
      cuisineTypes: ["western"],
      priceRange: "medium"
    });

    const response = await request(app).get("/api/restaurants");

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);
    expect(response.body.restaurants).toHaveLength(2);
  });

  it("should filter restaurants by priceRange", async () => {
    await createTestRestaurant({ name: "Cheap Sushi", priceRange: "low" });
    await createTestRestaurant({ name: "Premium Steak", priceRange: "high" });

    const response = await request(app).get("/api/restaurants?priceRange=low");

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.restaurants[0].priceRange).toBe("low");
  });

  it("should return 400 when restaurant id format is invalid", async () => {
    const response = await request(app).get("/api/restaurants/not-a-valid-id");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Invalid ID format");
  });

  it("should return 404 when restaurant does not exist", async () => {
    const missingId = new mongoose.Types.ObjectId();

    const response = await request(app).get(`/api/restaurants/${missingId}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Restaurant not found");
  });

  it("should create a restaurant", async () => {
    const response = await request(app)
      .post("/api/restaurants")
      .send({
        name: "New Sushi House",
        location: {
          address: "2 Test Street",
          geo: {
            type: "Point",
            coordinates: [174.7633, -36.8485]
          },
          distanceFromCampus: 0.7,
          googleMapsUrl: "https://maps.google.com/new"
        },
        cuisineTypes: ["japanese"],
        priceRange: "low"
      });

    expect(response.status).toBe(201);
    expect(response.body.restaurant.name).toBe("New Sushi House");
  });

  it("should delete restaurant and its menus", async () => {
    const restaurant = await createTestRestaurant();
    await createTestMenu(restaurant._id);

    const response = await request(app).delete(`/api/restaurants/${restaurant._id}`);

    expect(response.status).toBe(200);

    const remainingMenus = await Menu.find({ restaurantId: restaurant._id });
    expect(remainingMenus).toHaveLength(0);
  });
});
```

这个文件覆盖了：

- 获取全部餐厅
- 按条件过滤
- ID 格式错误
- 资源不存在
- 创建餐厅
- 删除餐厅时级联删除菜单

## 13. 写菜单 API 测试

新增：

```txt
Backend/tests/api/menus.api.test.js
```

建议覆盖：

```txt
GET /api/menus
```

- 返回全部菜单
- 按 `restaurantId` 过滤
- 按 `category` 过滤
- 按 `minPrice` / `maxPrice` 过滤

```txt
GET /api/menus/search/query
```

- 有 `q` 时返回搜索结果
- 没有 `q` 时返回 `400`

```txt
GET /api/menus/:id
```

- 有效 ID 返回菜单详情
- 无效 ID 返回 `400`
- 不存在 ID 返回 `404`

```txt
POST /api/menus
```

- 数据完整时创建成功
- 缺必填字段返回 `400`
- 餐厅不存在返回 `404`
- 负价格返回 `400`

```txt
PUT /api/menus/:id
```

- 更新成功
- 负价格返回 `400`
- 不存在 ID 返回 `404`

```txt
DELETE /api/menus/:id
```

- 删除成功
- 不存在 ID 返回 `404`

```txt
GET /api/menus/stats/categories
```

- 返回分类统计结果

## 14. 写登录和用户认证测试

新增：

```txt
Backend/tests/api/auth.api.test.js
```

建议覆盖：

```txt
POST /api/auth/login
```

- 正确邮箱密码返回 `200`
- 返回 body 中包含 `data.token`
- 缺邮箱或密码返回 `400`
- 密码错误返回 `401`

```txt
GET /api/users/me
```

- 不带 token 返回 `401`
- 带有效 token 返回当前用户
- 无效 token 返回 `401`

示例片段：

```js
const user = await createTestUser({
  email: "login@example.com",
  password: "password123"
});

const response = await request(app)
  .post("/api/auth/login")
  .send({
    email: "login@example.com",
    password: "password123"
  });

expect(response.status).toBe(200);
expect(response.body.data.token).toBeTruthy();
expect(response.body.data.user.email).toBe("login@example.com");
```

## 15. 写 Profile 测试

新增：

```txt
Backend/tests/api/profile.api.test.js
```

建议覆盖：

```txt
GET /api/profile
```

- 不带 token 返回 `401`
- 带 token 且用户没有 profile 时，自动创建默认 profile
- 返回默认 `defaultBudget`
- 返回默认 `defaultDistance`

```txt
PUT /api/profile
```

- 更新 `preferredCuisine`
- 更新 `favoriteFoodCategories`
- 更新 `defaultBudget`
- 更新 `defaultDistance`
- `preferredCuisine` 不是数组时返回 `400`
- `favoriteFoodCategories` 不是数组时返回 `400`
- 负数预算触发 schema validation，返回 `400`

## 16. 写 Favorites 测试

新增：

```txt
Backend/tests/api/favorites.api.test.js
```

建议覆盖：

```txt
POST /api/favorites
```

- 不带 token 返回 `401`
- 添加收藏成功
- 缺 `restaurantId` 返回 `400`
- `restaurantId` 格式错误返回 `400`
- 餐厅不存在返回 `404`
- 重复收藏返回 `409`

```txt
GET /api/favorites
```

- 返回当前用户收藏列表
- 返回数据中包含餐厅摘要信息

```txt
DELETE /api/favorites/:restaurantId
```

- 删除收藏成功
- 删除不存在的收藏返回 `404`
- `restaurantId` 格式错误返回 `400`

## 17. 每个测试文件的基本模板

大部分需要数据库的测试文件都可以用这个模板：

```js
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it
} from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import {
  clearMemoryDb,
  connectMemoryDb,
  disconnectMemoryDb
} from "./helpers/memoryDb.js";

describe("Some API", () => {
  beforeAll(async () => {
    await connectMemoryDb();
  });

  beforeEach(async () => {
    await clearMemoryDb();
  });

  afterAll(async () => {
    await disconnectMemoryDb();
  });

  it("should do something", async () => {
    // Arrange: 准备测试数据

    // Act: 发请求
    const response = await request(app).get("/api/some-route");

    // Assert: 检查结果
    expect(response.status).toBe(200);
  });
});
```

## 18. 写测试时的固定思路

每个测试用例都按三步写：

```txt
Arrange
准备数据

Act
执行操作，通常是发 HTTP 请求

Assert
断言结果
```

例子：

```js
it("should return one low price restaurant", async () => {
  // Arrange
  await createTestRestaurant({ name: "Cheap Sushi", priceRange: "low" });
  await createTestRestaurant({ name: "Expensive Steak", priceRange: "high" });

  // Act
  const response = await request(app).get("/api/restaurants?priceRange=low");

  // Assert
  expect(response.status).toBe(200);
  expect(response.body.count).toBe(1);
  expect(response.body.restaurants[0].name).toBe("Cheap Sushi");
});
```

## 19. 测试命名建议

推荐命名方式：

```js
it("should return all restaurants", async () => {});
it("should return 400 when search query is missing", async () => {});
it("should return 404 when restaurant does not exist", async () => {});
```

不推荐：

```js
it("test restaurant", async () => {});
it("case 1", async () => {});
it("works", async () => {});
```

好的测试名应该让人一眼知道：

- 测的是哪个行为
- 输入条件是什么
- 期望结果是什么

## 20. 初学阶段最重要的规则

```txt
一个 it 只测一个行为
```

不要在一个测试里同时测创建、查询、更新、删除。

```txt
每个测试都自己准备数据
```

不要依赖上一个测试创建的数据。

```txt
每个测试开始前清空数据库
```

这样失败时更容易定位问题。

```txt
正常场景和异常场景都要测
```

只测成功不够。接口很容易在错误输入时出 bug。

```txt
断言状态码，也断言 body
```

例如：

```js
expect(response.status).toBe(400);
expect(response.body.message).toBe("Invalid ID format");
```

## 21. 推荐实施顺序

不要一次性写完所有测试。建议按这个顺序推进：

```txt
第 1 步
安装 supertest 和 mongodb-memory-server

第 2 步
拆分 app.js 和 server.js

第 3 步
新增 vitest.api.config.js 和 package.json 测试脚本

第 4 步
创建 tests/api/helpers

第 5 步
写 smoke.api.test.js

第 6 步
写 restaurants.api.test.js

第 7 步
写 menus.api.test.js

第 8 步
写 auth.api.test.js

第 9 步
写 profile.api.test.js

第 10 步
写 favorites.api.test.js
```

这样每一步都可以运行：

```bash
npm run test:api
```

如果失败，就只需要检查刚刚新增的那一小部分。

## 22. 当前项目需要注意的点

### 22.1 现有 AI/RAG 测试不要混用

当前已有：

```txt
Backend/vitest.integration.config.js
Backend/tests/integration/
```

它们主要用于 AI/RAG 测试。

普通后端 API 测试建议使用：

```txt
Backend/vitest.api.config.js
Backend/tests/api/
```

### 22.2 响应格式目前不完全统一

当前项目里不同 controller 的返回格式不同。

`auth/profile/favorites` 返回：

```js
{
  code,
  msg,
  data
}
```

`restaurants/menus/users` 返回：

```js
{
  message,
  count,
  restaurants
}
```

或者：

```js
{
  message,
  menu
}
```

所以写测试时要按照当前真实代码断言，不要假设所有接口都是统一格式。

### 22.3 有些接口的 ObjectId 校验不完全一致

例如某些接口已经显式判断：

```js
mongoose.Types.ObjectId.isValid(id)
```

有些接口可能还没有。测试写出来后，如果发现返回 `500` 而不是预期的 `400`，说明接口本身可以改进。

这种情况不是测试错了，而是测试帮助我们发现了后端行为不一致。

## 23. 最终目标

完成后，你应该可以运行：

```bash
cd Backend
npm run test:api
```

并看到类似结果：

```txt
PASS tests/api/smoke.api.test.js
PASS tests/api/restaurants.api.test.js
PASS tests/api/menus.api.test.js
PASS tests/api/auth.api.test.js
PASS tests/api/profile.api.test.js
PASS tests/api/favorites.api.test.js
```

这说明：

- Express 路由可以被自动请求
- MongoDB 测试环境隔离
- 正常场景被覆盖
- 常见异常场景被覆盖
- 后端核心 API 有基本回归保护

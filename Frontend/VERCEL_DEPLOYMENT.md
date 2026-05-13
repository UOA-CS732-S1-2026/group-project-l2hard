# 前端 Vercel 部署说明

这份文档记录 Forkcast 前端当前的手动部署方式，以及以后 `main` 分支更新后如何重新发布到 Vercel。

## 为什么不用 GitHub 自动部署

当前 GitHub 仓库属于学校的 private GitHub organization。Vercel Hobby 免费版不能直接导入 private organization repo，否则会要求升级 Vercel Pro。

另外，课程邮件提醒 GitHub Actions minutes 是全班共享的有限资源，所以这里不使用 GitHub Actions 自动部署。

当前采用的方案是：

- 从本地电脑手动部署。
- 部署时使用本地最新的 `main` 分支代码。
- 不让 Vercel 直接连接学校 GitHub organization 仓库。
- 不创建 GitHub Actions workflow。
- 不消耗学校 GitHub Actions 额度。

## 当前 Vercel 项目

Vercel 账号：

```txt
rhan637
```

Vercel 项目名：

```txt
forkcast-frontend
```

当前 Vercel 生产地址：

```txt
https://forkcast-frontend-eta.vercel.app
```

已添加的自定义域名：

```txt
forkcast.win
```

## 前端环境变量

前端需要知道 Render 后端地址。这个变量已经添加到 Vercel Production 环境中：

Vercel Project -> Settings -> Environment Variables -> Production

```txt
VITE_API_BASE_URL=https://api.forkcast.win
```

注意：不要在最后加 `/`。代码里的 helper 会处理路径拼接。

## Render 后端 CORS

Render 后端需要允许前端域名访问。这里应该填前端域名，不是 API 域名。

Render 后端环境变量：

```txt
CLIENT_ORIGIN=https://forkcast.win
ADMIN_REGISTRATION_CODE=your_admin_registration_code
```

如果也使用 `www.forkcast.win`，再加：

```txt
CORS_ORIGINS=https://www.forkcast.win
```

修改 Render 环境变量后，需要重启 Render 后端服务。

## Cloudflare DNS

`forkcast.win` 当前由 Cloudflare 管理 DNS，所以需要在 Cloudflare 里配置。

根域名记录应该是：

```txt
Type: A
Name: @
Content: 76.76.21.21
Proxy status: DNS only
TTL: Auto
```

重点：Cloudflare 的云朵必须是灰色，也就是 `DNS only`。不要使用橙色的 `Proxied`。

已有的 `api.forkcast.win` 是后端 Render 域名记录，不属于前端部署，不要为了前端部署去改它。

## 本地 Git 忽略配置

Vercel CLI 会在本地生成这个目录：

```txt
Frontend/.vercel/
```

这个目录保存的是本机 Vercel 项目绑定信息，不应该提交到 GitHub。

当前这台电脑通过本地 Git exclude 忽略它：

```txt
D:\group-project-l2hard\.git\info\exclude
```

里面添加了：

```txt
Frontend/.vercel/
```

这个配置只影响本机，不会提交到 GitHub，也不会影响团队的 `main` 分支。

查看方式：

```bash
Get-Content .git/info/exclude
```

用 VS Code 打开：

```bash
code .git/info/exclude
```

## 第一次部署或新电脑部署

如果是在新电脑上第一次部署，进入前端目录：

```bash
cd Frontend
```

登录并绑定 Vercel 项目：

```bash
npx vercel
```

如果需要手动绑定到已有项目：

```bash
npx vercel link --yes --project forkcast-frontend
```

确认环境变量是否存在：

```bash
npx vercel env ls
```

如果缺少 `VITE_API_BASE_URL`，添加：

```bash
"https://api.forkcast.win" | npx vercel env add VITE_API_BASE_URL production
```

## main 更新后如何重新发布

以后团队把新代码合并到 `main` 后，如果你要重新发布前端，按下面步骤操作。

### 1. 确认当前改动是否已经保存

如果你正在 `HRY_setup_for_project` 或其他分支上写东西，先确认工作区状态：

```bash
git status
```

如果有未提交改动，先 commit 或 stash，避免切换分支时丢失工作。

### 2. 切到 main

```bash
git switch main
```

### 3. 拉取最新 main

```bash
git pull origin main
```

### 4. 进入前端目录

```bash
cd Frontend
```

### 5. 发布到 Vercel 生产环境

```bash
npx vercel --prod --yes
```

这一步会把你本地当前 `main` 分支里的 `Frontend` 代码上传到 Vercel，并发布到生产环境。

它不会运行 GitHub Actions，也不会消耗学校 organization 的 Actions minutes。

### 6. 发布完成后验证

优先打开：

```txt
https://forkcast.win
```

如果 DNS 还没完全生效，也可以先打开：

```txt
https://forkcast-frontend-eta.vercel.app
```

打开浏览器 DevTools 的 Network 面板，确认 API 请求发往：

```txt
https://api.forkcast.win/api/...
```

如果请求发往：

```txt
https://forkcast.win/api/...
```

说明 Vercel 的 `VITE_API_BASE_URL` 没有正确应用。检查 Vercel 环境变量后重新部署：

```bash
cd Frontend
npx vercel --prod --yes
```

### 7. 如果还要继续写文档或自己的分支

部署完成后，可以切回自己的分支：

```bash
git switch HRY_setup_for_project
```

## 当前已完成的部署记录

- 已从本地 `main` 分支完成一次 Vercel 生产部署。
- Vercel 构建成功。
- 已确认线上 bundle 中包含 `https://api.forkcast.win`。
- 已把 `VITE_API_BASE_URL=https://api.forkcast.win` 添加到 Vercel Production 环境变量。
- 已把 `forkcast.win` 添加到 Vercel 项目。
- Cloudflare 中 `forkcast.win` 的 A record 需要指向 `76.76.21.21`，并设置为 `DNS only`。
- 本地 `Frontend/.vercel/` 已通过 `.git/info/exclude` 忽略，避免误提交。


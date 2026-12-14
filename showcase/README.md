# 和生序项目展示站

这是和生序项目的正式展示站。页面结合品牌水彩插画与 8 张真实运行截图，展示微信小程序 / App 双端产品、49,479 条食物目录、序序相机识别闭环、序序 AI、技术架构和生产部署链路。

- 在线地址：<https://tl66666.github.io/heshengxu-health/>
- GitHub 仓库：<https://github.com/tl66666/heshengxu-health>
- Android 安装包：[`GitHub 直链下载`](https://github.com/tl66666/heshengxu-health/raw/refs/heads/main/assets/showcase/heshengxu-android.apk?v=20261214-a54d5045)
- 微信小程序码：[`打开小程序码`](../assets/showcase/mini-program-code.jpg)

展示站同时提供微信小程序入口，扫描项目根目录 `assets/showcase/mini-program-code.jpg` 中的小程序码即可体验。

## 本地运行

在仓库根目录执行：

```powershell
npx vite showcase --host 127.0.0.1 --port 4173
```

然后打开 <http://127.0.0.1:4173/>。如果 4173 端口已被占用，Vite 会提示实际端口。

展示站只依赖静态 HTML/CSS/JavaScript，不会读取数据库、API Key 或生产环境变量。插画通过 `../assets/illustrations/` 引用，实机截图位于 `../assets/showcase/runtime/`，资源目录只有一份，避免展示站产生重复素材。

## 页面内容

- 双端产品首屏与真实运行截图证据墙
- 49,479 条食物目录与常见食物优先策略
- 序序相机从图片读取、视觉理解、营养估算、用户确认到保存记录的闭环
- 饮食、体重、饮水、运动、睡眠、心情、生理期、用药、轻断食和计划能力
- 序序聊天的真实回复与服务端 AI 安全边界
- uni-app、NestJS、Prisma、PostgreSQL、Docker、GHCR、Azure 和 CloudBase 链路
- 已完成范围与小程序/App 发布前仍需准备的审核事项

## 静态部署

执行 `npx vite build showcase` 后，`showcase/dist/` 是可以直接部署的静态目录，原始插画会被复制到输出目录的 `assets/` 下。开发源文件仍只保留一份 `assets/illustrations/`。

仓库通过 `.github/workflows/deploy-showcase.yml` 自动构建并发布 GitHub Pages。推送到 `main` 且修改展示站或插画资源时，会触发新的部署。

## 双端构建入口

- 微信小程序正式上传目录：`apps/mini/dist/build/mp-weixin`。先执行仓库根目录的 `scripts/build-mini.ps1`，脚本会远程化位图并校验体积；最近一次产物约 0.88 MB。
- HBuilderX App 源码目录：`D:\heshengxu-mini\apps\mini`。这是仓库源码的英文路径联接，不是构建产物。
- `dist/dev/mp-weixin` 仅用于开发预览，不能作为正式上传包。
- Android 测试包：[`GitHub 直链下载`](https://github.com/tl66666/heshengxu-health/raw/refs/heads/main/assets/showcase/heshengxu-android.apk?v=20261214-a54d5045)，仓库内文件位于 `assets/showcase/heshengxu-android.apk`。

## 2026-10-13 特色更新

新增版本答案与薄肌养成专章，使用用户提供的五张最新版产品原图。五张图按首页入口、成长书柜、薄肌今日、圣经目录、纸张阅读直接铺开，书柜占据主展位。支持锚点导览、键盘打开图片与可滚动的大图阅读；手机端顺序堆叠，图片保留完整比例。展示 40 篇指南、八章圣经、阅读到行动的流程及四维评分规则；不把待开启或未记录状态伪装成真实分数。

当前 Android 下载已更新为 2026-12-14 的新包：版本 0.1.0/100、15,989,277 bytes，元数据在 assets/showcase/downloads.json。生产构建后运行 node scripts/verify-public-showcase.mjs --built，核对资源白名单、APK体积和 SHA256。

## 2026-10-16 展示结构调整

首屏主入口回到完整产品，在功能全貌导航后依次介绍真实记录、AI 相机、食物库、日常追踪和序序陪伴，再展开版本答案与薄肌养成。新增特色仍保留首屏快捷入口和五张原图。所有原有功能章节、图片、技术交付和下载入口继续保留。

## 2026-10-16 安装包更新

更新用户提供的 17:04 Android 测试包，包含饮水杯子比例修复。版本仍为 0.1.0/100，15,745,656 bytes。下载缓存标识由更新日期与 SHA256 前八位组成，同日换包也会获得新链接。体验区区分 Android 下载与微信小程序扫码，提供备用下载、文件校验和三项使用说明；全部原有功能与图片继续保留。

## 2026-12-11 安装包更新

更新用户提供的 16:25 Android 安装包，版本仍为 0.1.0/100，15,753,848 bytes。确认包内包含完整照片组件、识别空状态、聊天错误兜底与旧饮食入口跳转。SHA256 为 A43DF3A8F0710E45B4782F0A6DF31A714465F309EF054A395DFCFEDE56F55498，下载缓存标识为 `20261211-a43df3a8`。项目展示页、GitHub README 和个人网站的所有当前下载入口同步更新，保留原有功能介绍和用户截图。

## 2026-12-14 安装包更新

更新用户提供的 11:44 Android 安装包，版本仍为 0.1.0/100，15,989,277 bytes（15.25 MiB）。包内 manifest 和原生功能声明均包含 Camera，识别页采用底部固定主操作。SHA256 为 A54D50458E95E9F5425647F73341FFB87040A4E2FC6BEFCEAC10F4C3E3A3604F，当前下载缓存标识为 `20261214-a54d5045`。GitHub、项目展示页及个人网站同步下载入口，原有功能和截图保留。

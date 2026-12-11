# 和生序生产部署

本文档描述当前生产环境的真实组成、部署顺序和安全边界。

## 当前生产资源

| 资源 | 当前值 |
| --- | --- |
| Azure 资源组 | rg-heshengxu-prod |
| PostgreSQL | psql-heshengxu-prod-tl |
| Container Apps 环境 | cae-heshengxu-prod |
| API Container App | api-heshengxu-prod |
| API 地址 | https://api-heshengxu-prod.yellowsky-5fa044e1.eastasia.azurecontainerapps.io |
| API 镜像 | GitHub Container Registry 公共镜像 |
| 素材 CDN | https://tl-d2ghzbl1p09ccaae3-1474520495.tcloudbaseapp.com/heban |

原部署记录为 0.5 CPU、1 GiB 内存，最小实例 0，最大实例 2；实际运行配置应登录 Azure 后重新核对。容器启动时执行 Prisma 迁移，健康检查为 /health。

## 服务边界

- uni-app 客户端只保存公开的 HTTPS API/CDN 地址。
- NestJS API 负责认证、业务规则、AI 代理和审计边界。
- PostgreSQL 是服务端业务数据的事实来源。
- CloudBase AI Gateway 提供混元文本模型调用。
- GLM 视觉 API 提供食物图片识别。
- CloudBase 静态托管/CDN 承载原始插画资源。
- Docker 负责可复现构建，GitHub Container Registry 负责镜像发布，Azure Container Apps 负责运行。

## 必需环境变量

以 apps/api/.env.example 为模板，在 Azure Secret/环境变量中配置：

- DATABASE_URL
- API_PORT
- AUTH_TOKEN_SECRET
- WECHAT_APP_ID
- WECHAT_APP_SECRET
- CLOUDBASE_AI_BASE_URL
- CLOUDBASE_AI_API_KEY
- CLOUDBASE_AI_TEXT_MODEL
- CLOUDBASE_AI_VISION_BASE_URL
- CLOUDBASE_AI_VISION_API_KEY
- CLOUDBASE_AI_VISION_MODEL
- FOOD_RECOGNITION_VISION_PROVIDER
- FOOD_RECOGNITION_STORAGE_PROVIDER

真实值不得写入仓库、镜像、小程序包、日志或文档。当前微信 AppSecret 已保存为 Azure Secret wechat-app-secret，并由 WECHAT_APP_SECRET 引用。

## API 镜像发布

GitHub Actions 的 API 镜像工作流会构建 Dockerfile.api 并推送到 GitHub Container Registry。生产部署必须使用不可变的提交标签或版本标签：

    docker build -f Dockerfile.api -t ghcr.io/tl66666/heshengxu-health/api:<tag> .
    docker push ghcr.io/tl66666/heshengxu-health/api:<tag>

Azure 更新镜像后等待新修订版就绪，再执行：

    curl.exe -sS https://api-heshengxu-prod.yellowsky-5fa044e1.eastasia.azurecontainerapps.io/health

期望响应包含 data.status = ok。

## 小程序生产构建

先上传 dist/mini-assets 到 CloudBase 静态托管，再设置公开构建变量：

    $env:VITE_MINI_API_BASE_URL='https://api-heshengxu-prod.yellowsky-5fa044e1.eastasia.azurecontainerapps.io/api/v1'
    $env:VITE_MINI_ASSET_BASE_URL='https://tl-d2ghzbl1p09ccaae3-1474520495.tcloudbaseapp.com/heban'
    ./scripts/build-mini.ps1

构建产物为 apps/mini/dist/build/mp-weixin。原始插画保留在 assets/illustrations，不压缩或删除。

## 微信后台配置

微信公众平台的开发管理 -> 开发设置 -> 服务器域名应配置：

- request 合法域名：API 域名
- downloadFile 合法域名：素材域名

当前两项已保存并验证。正式上架还需要完成备案审核、隐私说明和版本审核。

## 本地 Docker

    docker build -f Dockerfile.api -t heshengxu-api:local .
    docker run --rm -p 3000:3000 --env-file apps/api/.env heshengxu-api:local

本地数据库可使用 infra/docker/docker-compose.yml。不要把生产数据库连接字符串用于本地开发。

## 数据与功能状态

服务端已保存并支持验证的能力包括健康档案、体重、饮食、运动和睡眠等已接入 API 的记录。饮水、心情、生理期、用药和轻断食当前以本机保存为主，跨设备同步尚未完成。序序相机不默认保存原始用户照片。

## 备份、监控与回滚

- 为 PostgreSQL 保留自动备份，并定期演练恢复。
- 监控 /health、5xx、AI 超时、数据库连接和 Azure 成本。
- 发布记录包含客户端版本、API 镜像标签、迁移编号和素材域名。
- 回滚 API 时先切换到上一版镜像，再评估数据库迁移兼容性。
- 不通过删除生产数据来回滚应用版本。


## 2026-12-08 图片与序序响应排查

- 生产 CDN 的十张原关键图片均返回 HTTP 200，包括头像、水滴、运动、首页插画和杯子。带微信 Referer 的水滴原图完整下载为 517,210 bytes，本机约 0.62 秒；这不能替代真机网络日志，但未发现资源过期。
- 本地缓存可能被微信清理，而此前保存的路径映射仍会被直接使用。客户端现会检查文件是否存在、失效时回退 CDN、容忍缓存下载失败并退避重试；只更新图片缓存索引，不清空健康记录。
- 资源缓存此前忽略 VITE_MINI_ASSET_BASE_URL，现与构建配置统一。首启预热仅保留四张共用素材（约 2.8 MB），其余按页面首次渲染加载；原来十张合计约 13.1 MB。原始素材保留。
- Hy3 日常聊天默认传 thinking.type=disabled；需要恢复推理时在服务端设置 CLOUDBASE_AI_TEXT_THINKING=enabled。视觉识别及其他模型不传该参数。同一句合成测试，生产模型网关默认调用约 5.43 秒，关闭推理约 2.06 秒；这是单组直连测试，不是小程序完整链路或 P95。编译后的客户端另一次短回复测试约 1.66 秒。
- 小程序发往聊天接口的上下文收束为最近十二条，与服务端处理窗口一致，避免长会话超过 DTO 二十条上限。

### 真机配置核对

在微信公众平台的开发管理 → 开发设置 → 服务器域名中核对实际线上配置；开发者工具的“不校验合法域名”不能替代真机配置。

- downloadFile 合法域名应包含 https://tl-d2ghzbl1p09ccaae3-1474520495.tcloudbaseapp.com （填写域名，不带 /heban 路径）。
- request 合法域名应包含 https://api-heshengxu-prod.yellowsky-5fa044e1.eastasia.azurecontainerapps.io 。
- 若真机报 url not in domain list，应先完成对应域名配置，再重新启动小程序验证；不要通过清空全部小程序数据修复图片问题。

配置依据：[CloudBase downloadFile 域名指引](https://docs.cloudbase.net/lowcode/practices/miniapp-guide/downloadfile-guide)。模型参数依据：[腾讯云深度思考参数](https://cloud.tencent.com/document/product/1823/131208)、[CloudBase SDK 参数透传](https://docs.cloudbase.net/ai/sdk-reference/api)。

### 本次发布边界

12 月 8 日排查时，本机 Azure CLI 未登录，后端部署暂未完成。以下是后续恢复登录后的实际发布记录。

### 2026-12-11 部署与完整插画展示

- 微软账号完成多重身份验证后，Azure 门户与 CLI 均已恢复访问。没有修改租户安全策略。
- `api-heshengxu-prod--0000010` 使用 `ghcr.io/tl66666/heshengxu-health/api:sha-56c8094`，状态 Healthy / Provisioned，接管 100% 流量。健康接口返回 HTTP 200，本机一次请求约 1.85 秒。
- 最低实例数读取到原本就是 1，部署保持不变；不再把本次持续慢回复归因于最低实例数为 0。
- 在新修订版容器内直接调用实际 CloudBaseAiClient，使用无个人信息的合成问题，成功返回 104 字符，模型调用耗时 2,567 ms。这不包含微信网络、聊天接口鉴权与数据库链路，也不是 P95。
- 心情、睡眠和运动页插画改为 `widthFix`，容器随原图比例展开。心情页使用完整的 `program-mood.png`，不再裁切底部；文案放在图片下方。浏览器手机尺寸检查确认图像比例与原图一致、无横向溢出。
- 微信正式构建 1.79 MB，预览目录 1.82 MB，原始素材保留。客户端缓存修复和页面调整仍需通过微信开发者工具上传新版后，才能在真机所用版本中生效。

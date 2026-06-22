# AI Layout 产品说明文档

## 1. 产品概述

AI Layout 是一个面向服装设计师、艺术作品集创作者和品牌工作室的 AI 排版工具。用户输入系列概念后，系统会通过 DeerFlow 智能体分析设计语义，推荐排版风格和字体组合，并生成可预览、可导出的作品集版式。

当前版本是可运行 Demo：

- 前端完整实现首页、登录注册、引导页、工作台、新建项目、模板库、导出记录、用量统计、订阅方案。
- 后端使用 FastAPI 提供业务 API。
- DeerFlow 作为 AI 后端入口；不可用时自动使用 mock fallback。
- 导出文件当前为 mock 文件，保留 `IDML / PSD / PPTX / PDF` 的接口与流程。

## 2. 目标用户

| 用户 | 使用场景 | 核心需求 |
| --- | --- | --- |
| 服装设计学生 | 毕业设计、课程作品集 | 快速整理作品集叙事和页面版式 |
| 独立设计师 | 系列发布、Lookbook、品牌提案 | 输出具有编辑感的视觉材料 |
| 品牌工作室 | 内部提案、发布会资料、品牌手册 | 团队化、可复用、可导出的排版流程 |

## 3. 核心能力

- 概念输入：输入系列主题、灵感来源、风格取向和情绪表达。
- AI 分析：提取关键词、风格方向、情绪、叙事线索。
- 风格确认：在推荐排版方案中选择最终方向。
- 字体搭配：选择字体组合并实时预览文字排版。
- 版式生成：生成多页 Spread 预览。
- 八阶段设计叙事：封面、灵感、概念情绪板、廓形草图、面料实验、试衣效果图、系列款式图、时装大片。
- 文件导出：选择 `IDML`、`PSD`、`PPTX`、`PDF` 格式并生成下载文件。
- 模板库：从作品集、Lookbook、时装周、毕业设计、品牌手册等模板开始创作。
- 数据统计：查看项目数、导出数、AI 调用次数、配额使用情况。
- 订阅方案：支持免费版、专业版、工作室版展示和月付/年付切换。

## 4. 页面与路由

| 页面 | 路由 | 说明 |
| --- | --- | --- |
| 首页 | `/` | 产品介绍、作品集预览、开始创作、登录入口 |
| 登录弹窗 | `/?auth=login` | 登录后进入工作台 |
| 注册弹窗 | `/?auth=register` | 注册后进入新手引导 |
| 引导 1 | `/onboarding/concept` | 介绍概念输入 |
| 引导 2 | `/onboarding/style` | 介绍 AI 风格匹配 |
| 引导 3 | `/onboarding/export` | 介绍预览和导出 |
| 我的项目 | `/app/projects` | 工作台首页、项目概览、最近项目 |
| 选择创作路径 | `/app/create/mode` | 新建项目 Step 01 |
| 输入设计概念 | `/app/create/concept` | 新建项目 Step 02 |
| AI 分析结果 | `/app/create/analysis` | 展示 DeerFlow/mock 分析结果 |
| 排版风格确认 | `/app/create/style` | 选择布局风格 |
| 字体搭配 | `/app/create/fonts` | 选择字体组合 |
| 版式预览与导出 | `/app/create/preview` | 预览 Spread 并选择导出格式 |
| 导出成功 | `/app/exports/:exportId/success` | 下载文件、重新创作、返回项目 |
| 模板库 | `/app/templates` | 模板分类筛选与列表 |
| 模板详情抽屉 | `/app/templates/:templateId` | 右侧抽屉展示模板详情 |
| 导出记录 | `/app/exports` | 历史导出文件列表 |
| 用量统计 | `/app/usage` | 配额、趋势、风格偏好 |
| 订阅方案 | `/pricing?cycle=monthly/yearly` | 套餐展示与计费周期切换 |

## 5. 主流程

```mermaid
flowchart LR
  A["首页"] --> B["登录 / 注册"]
  B --> C["我的项目"]
  C --> D["新建项目"]
  D --> E["选择创作路径"]
  E --> F["输入设计概念"]
  F --> G["AI 分析结果"]
  G --> H["排版风格确认"]
  H --> I["字体搭配"]
  I --> J["版式预览与导出"]
  J --> K["导出成功"]
  K --> L["下载文件"]
  K --> C
  C --> M["模板库"]
  M --> F
  C --> N["导出记录"]
  C --> O["用量统计"]
  O --> P["订阅方案"]
```

## 6. 技术架构

```txt
fashion-tech-agent/
├─ src/
│  ├─ App.tsx              # 前端页面、路由、主要交互
│  ├─ index.css            # AI Layout 视觉风格
│  ├─ services/api.ts      # 前端 API client
│  └─ types/index.ts       # 前端类型
└─ backend/
   ├─ main.py              # FastAPI 入口
   ├─ app/api/             # API 路由
   │  ├─ routes.py
   │  ├─ auth.py
   │  ├─ projects.py
   │  ├─ templates.py
   │  ├─ exports.py
   │  └─ usage.py
   ├─ app/models/schemas.py
   ├─ app/services/
   │  ├─ ai_layout_service.py
   │  └─ deerflow_client.py
   └─ generated/           # mock spread SVG 和 mock export 文件
```

## 7. 后端 API

### 健康检查

```txt
GET /api/health
```

返回 DeerFlow 是否启用、是否连通、base URL。

### 账户

```txt
POST /api/auth/login
POST /api/auth/register
GET  /api/auth/me
POST /api/auth/logout
```

当前使用 mock token 和内存用户。

### 项目

```txt
GET    /api/projects
POST   /api/projects
GET    /api/projects/{project_id}
PATCH  /api/projects/{project_id}
DELETE /api/projects/{project_id}
```

### AI 分析

```txt
POST /api/projects/{project_id}/analyze
```

后端会优先调用 DeerFlow：

```txt
DeerFlowClient.analyze_concept(concept_text, mode, template_id)
```

如果 DeerFlow 不可用或返回格式不可解析，则返回本地 mock 分析结果。

### 生成版式

```txt
POST /api/projects/{project_id}/generate-layout
```

后端会优先调用 DeerFlow：

```txt
DeerFlowClient.generate_layout(payload)
```

fallback 时生成 8 张与工作流阶段对应的 mock Spread SVG，并返回可预览 URL。

### 模板库

```txt
GET /api/templates
GET /api/templates/{template_id}
```

支持分类筛选：作品集、LOOKBOOK、时装周、毕业设计、品牌手册。

### 导出

```txt
POST /api/projects/{project_id}/exports
GET  /api/exports
GET  /api/exports/{export_id}
```

当前导出为 mock 文件，会写入：

```txt
backend/generated/ai-layout/exports/
```

### 用量

```txt
GET /api/usage/summary
GET /api/usage/monthly
```

返回本月项目数、导出数、AI 调用次数、配额、趋势和模式占比。

## 8. DeerFlow 接入方式

环境变量：

```env
DEERFLOW_ENABLED=true
DEERFLOW_BASE_URL=http://localhost:2026
DEERFLOW_ASSISTANT_ID=ai-layout
DEERFLOW_TIMEOUT_SECONDS=60
DEERFLOW_SKILL_SYNC_ENABLED=true
FASHION_WORKFLOW_SKILL_NAME=fashion-portfolio-workflow
DEER_FLOW_INTERNAL_AUTH_TOKEN=
```

`fashion-portfolio-workflow` 随仓库存放在 `skills/custom/`。首次 AI 请求前，后端会自动打包、上传、安装并启用该 skill；`GET /api/health` 同时返回 DeerFlow 连通状态与 skill 是否 ready。连通时，AI 分析生成 continuity ledger 和八阶段计划，版式生成再据此返回八组 prompt；不连通时仍保持同一八阶段数据契约并自动 fallback。

DeerFlow prompt 目标：

- 分析用户设计概念。
- 输出包含创意方向、连续性约束和参考图 ID 的结构化 JSON。
- 生成严格有序的八阶段版式计划、字体建议和图像生成 prompt。

## 9. 启动方式

### 后端

```bash
cd fashion-tech-agent/backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

健康检查：

```txt
http://localhost:8000/api/health
```

### 前端

```bash
cd fashion-tech-agent
npm install
npm run dev
```

默认地址：

```txt
http://localhost:5173
```

前端环境变量：

```env
VITE_API_BASE_URL=http://localhost:8000
```

### Docker 服务器部署

生产/服务器部署推荐使用 Docker Compose：

```bash
cd fashion-tech-agent
cp .env.docker.example .env
docker compose up -d --build
```

默认暴露端口：

```txt
http://localhost:8080
```

容器结构：

```txt
frontend container
  ├─ Nginx
  ├─ React build static files
  └─ proxy /api /uploads /generated -> backend:8000

backend container
  ├─ FastAPI / Uvicorn
  ├─ AI Layout business API
  ├─ DeerFlowClient
  └─ volumes:
     ├─ /app/generated
     └─ /app/uploads
```

Docker 环境变量：

```env
FRONTEND_PORT=8080
VITE_API_BASE_URL=
DEERFLOW_ENABLED=true
DEERFLOW_BASE_URL=http://host.docker.internal:2026
DEERFLOW_ASSISTANT_ID=ai-layout
DEERFLOW_TIMEOUT_SECONDS=60
DEERFLOW_SKILL_SYNC_ENABLED=true
FASHION_WORKFLOW_SKILL_NAME=fashion-portfolio-workflow
DEER_FLOW_INTERNAL_AUTH_TOKEN=
IMAGE_GENERATION_ENABLED=true
IMAGE_GENERATION_API_KEY=
```

说明：

- `VITE_API_BASE_URL` 默认留空，前端会使用同源路径，请求由 Nginx 代理到后端容器。
- 如果 DeerFlow 跑在同一台服务器宿主机上，使用 `http://host.docker.internal:2026`。
- 如果 DeerFlow 也在同一个 compose 网络里，改成对应服务名，例如 `http://deerflow:2026`。
- `generated` 和 `uploads` 使用 Docker volume 保存，避免容器重建后导出文件丢失。

## 10. 当前限制

- 用户、项目、模板、导出记录均为内存数据，重启后新建数据会丢失。
- 导出文件是 mock 文本文件，不是真实可编辑 IDML/PSD/PPTX/PDF。
- 未配置图像模型 API key 时，八阶段预览使用阶段化 mock SVG；配置后会逐阶段调用图像模型。
- 支付、团队协作、品牌字体上传还未接入真实服务。
- DeerFlow 返回结构未知时会自动回退到 mock，后续可以根据真实 DeerFlow API 调整解析逻辑。

## 11. 后续迭代建议

1. 接入数据库，持久化用户、项目、分析结果、版式和导出记录。
2. 明确 DeerFlow 的正式响应结构，替换当前宽松解析。
3. 接入真实文件生成服务，输出可编辑 IDML/PSD/PPTX/PDF。
4. 加入上传图片、素材管理和品牌字体管理。
5. 增加支付系统和订阅权限控制。
6. 将 `App.tsx` 中的大组件拆分到 `features/` 和 `pages/` 目录，便于长期维护。

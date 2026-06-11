# Fashion-Tech-Agent

Fashion Tech Agent 是一个用于上传服装照片并生成服装技术图、款式图和 Tech Pack 的前后端项目。

## Tech Stack

- React + Vite + TypeScript
- Tailwind CSS
- shadcn/ui 风格组件
- lucide-react 图标
- FastAPI 业务后端
- DeerFlow Agent 接入
- Tongyi-MAI/Z-Image-Turbo 图像生成接入

## Project Structure

```txt
src/
  components/
  data/
  services/
  types/
backend/
  app/
    api/
    core/
    models/
    services/
  main.py
  requirements.txt
```

## Frontend

```bash
npm install
npm run dev
```

默认前端地址：

```txt
http://localhost:5173
```

前端环境变量参考 `.env.example`：

```env
VITE_API_BASE_URL=http://localhost:8000
```

## Backend

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

默认业务后端地址：

```txt
http://localhost:8000
```

健康检查：

```txt
http://localhost:8000/api/health
```

后端环境变量参考 `backend/.env.example`。

## DeerFlow

业务后端默认连接本地 DeerFlow Gateway：

```txt
http://localhost:2026
```

需要确保 DeerFlow Gateway 使用的 `DEER_FLOW_INTERNAL_AUTH_TOKEN` 与业务后端一致。

## Image Generation

图像生成默认模型：

```txt
Tongyi-MAI/Z-Image-Turbo
```

后端会从环境变量读取图像生成 API Key：

```env
IMAGE_GENERATION_API_KEY=
SILICONFLOW_API_KEY=
OPENAI_API_KEY=
```

如果模型接口失败，后端会自动回退到本地 mock SVG，保证页面不会崩溃。

## API

业务后端提供：

```txt
GET  /api/health
POST /api/upload
POST /api/tasks
GET  /api/tasks/{task_id}
GET  /api/tasks/{task_id}/result
```

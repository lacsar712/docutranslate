# DocuTranslate

基于大语言模型的轻量级本地文件翻译工具。支持 pdf / docx / xlsx / md / txt / json / epub / srt / ass 等多种格式，提供 Web UI 与 RESTful API。

## 🛠 技术栈
- Backend: Python 3.11 + FastAPI + Uvicorn
- Frontend: Vue 3 + Vite + Tailwind（构建产物已内置于 `docutranslate/static`）
- 包管理: uv
- 容器: Docker / Docker Compose

## 🚀 启动指南 (How to Run)
1. 确保 Docker Desktop 已启动。
2. （可选）复制环境变量模板并填写 AI 平台配置：
   ```bash
   copy .env.example .env
   ```
   不配置 `.env` 也可以启动，在 Web 界面中填写 API Key 即可。
3. 在根目录执行：`docker compose up --build`
4. 等待容器启动完成...

## 🔗 服务地址 (Services)
- Web UI: http://localhost:8025
- API 文档 (Swagger): http://localhost:8025/docs
- MCP SSE: http://localhost:8025/mcp/sse

## ✅ Verification
1. 打开 Web UI（http://localhost:8025），确认页面正常加载。
2. 在设置中填写 AI 平台的 `base_url` / `api_key` / `model_id`。
3. 上传一个 `.txt` 或 `.docx` 文件，发起翻译并确认可下载结果。
4. （可选）访问 http://localhost:8025/docs 查看 API 是否可用。

## 📦 常用命令

```bash
# 构建并启动（前台）
docker compose up --build

# 后台启动
docker compose up --build -d

# 查看日志
docker compose logs -f

# 停止并移除容器
docker compose down
```

翻译结果默认输出到宿主机的 `./output` 目录。

## ✨ 功能概览
- 多格式文件翻译，支持自动术语表
- PDF 解析（minerU 在线 / 本地部署），可识别表格、公式、代码
- Word / Excel 保持原格式翻译
- 多 AI 平台兼容，支持自定义提示词与并发
- 局域网多人访问、异步多任务

> 翻译 PDF 时会先转为 Markdown，会丢失原排版；对排版要求高时请留意。

## 🖥 界面预览

**UI 界面**：
![UI界面](./images/UI界面.png)

## ⚙️ 本地开发（非 Docker）

```bash
# 安装依赖
uv sync --no-dev --extra mcp

# 启动 Web UI（默认 http://127.0.0.1:8010）
uv run docutranslate -i

# 允许局域网访问
uv run docutranslate -i --host 0.0.0.0
```

前端源码位于 `frontend/`，修改后需重新构建并同步到 `docutranslate/static`。

## 🐳 Docker 镜像源配置 (Docker Registry Configuration)

### 推荐配置（基于实际项目验证）

#### 1. Docker 镜像源
**使用官方 Docker Hub 镜像**（已验证稳定可用）

```yaml
# docker-compose.yml 示例
services:
  app:
    build: .
    ports:
      - "8025:8010"
```

#### 2. Python / uv 依赖源
**使用清华 PyPI 镜像**（国内访问快）

在 `Dockerfile` 中已配置：
```dockerfile
ENV UV_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple \
    PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple
```

#### 3. 前端构建加速规范（如需改前端）

1. **本地预处理**: 提交前在 `frontend/` 运行一次 `npm install`，确保 `package-lock.json` 最新。
2. **锁文件提交**: **不要**在 `.gitignore` 中忽略锁文件。
3. **容器内安装**: 若单独构建前端镜像，使用 `npm ci` 代替 `npm install`。

### 常用镜像推荐

| 技术栈 | 推荐镜像 | 说明 |
| :--- | :--- | :--- |
| Python | `python:3.11-slim` | 后端运行与构建 |
| Node.js | `node:20-alpine` | 前端构建（可选） |
| Nginx | `nginx:alpine` | 前端生产环境（可选） |

### 使用建议

1. ✅ **优先使用官方镜像**：稳定可靠，无需配置镜像代理
2. ✅ **使用 slim / Alpine 版本**：镜像体积小，构建速度快
3. ✅ **配置国内 PyPI / npm 源**：加速依赖下载
4. ✅ **多阶段构建**：减小最终镜像体积

### 常见问题

**Q: Docker 镜像拉取失败？**  
A: 检查网络连接，确保 Docker Desktop 正常运行。

**Q: uv / pip 安装很慢？**  
A: 确认 Dockerfile 中已配置清华源：`https://pypi.tuna.tsinghua.edu.cn/simple`

**Q: 是否需要配置 Docker Hub 镜像加速器？**  
A: 通常不需要，官方镜像可以直接拉取。如遇到问题再考虑配置。

**Q: Docker 端口冲突？**  
A: 按项目约定修改宿主机端口。本项目文件夹对应 `GSB0825`，Web 端口为 `8025`。可在 `docker-compose.yml` 中调整 `"8025:8010"` 左侧端口。

**Q: 容器能启动但浏览器打不开？**  
A: 确认启动参数包含 `--host 0.0.0.0`（本仓库 Dockerfile 已配置）。

## 📄 License

本项目基于上游开源项目修改，遵循 [MPL-2.0](./LICENSE) 协议。

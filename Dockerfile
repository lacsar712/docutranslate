# 构建阶段
FROM python:3.11-slim AS builder

ENV UV_HTTP_TIMEOUT=300 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_NO_DEV=1 \
    UV_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple \
    PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple

WORKDIR /app

# 安装 uv
RUN pip install --no-cache-dir uv

# 创建虚拟环境并安装依赖
COPY pyproject.toml uv.lock ./
COPY docutranslate ./docutranslate
RUN uv venv && uv sync --frozen --extra mcp

# 运行阶段
FROM python:3.11-slim

LABEL description="DocuTranslate - Document translation tool"

ENV PATH="/app/.venv/bin:$PATH" \
    DOCUTRANSLATE_PORT=8010 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# 只安装运行时必需的系统依赖
RUN apt-get update && apt-get install -y --no-install-recommends \
    pandoc \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/* /root/.cache

# 从构建阶段复制虚拟环境与源码
COPY --from=builder /app/.venv /app/.venv
COPY --from=builder /app/docutranslate /app/docutranslate

# 创建输出与数据挂载点
RUN mkdir -p /app/output

EXPOSE 8010

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD curl -f http://localhost:${DOCUTRANSLATE_PORT}/service/meta || exit 1

# 必须绑定 0.0.0.0，否则 Docker Desktop 无法从宿主机访问
ENTRYPOINT ["docutranslate", "-i", "--host", "0.0.0.0", "--with-mcp"]

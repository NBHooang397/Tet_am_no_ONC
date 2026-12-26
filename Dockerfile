# Backend Python API (optimized for Render Free 512 MB RAM)
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    USE_U2NETP=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    fonts-dejavu-core \
    libglib2.0-0 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Pre-download lightweight u2netp.onnx (4.7 MB) so background removal fits comfortably in 512 MB RAM
RUN mkdir -p /app/models && \
    curl -fL "https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx" \
      -o /app/models/u2netp.onnx

COPY api.py processor.py palette.py chart.py ./

EXPOSE 8000

CMD ["sh", "-c", "uvicorn api:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]

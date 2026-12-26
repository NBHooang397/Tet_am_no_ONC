#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

if [ ! -f "frontend/dist/index.html" ]; then
  echo ">>> Đang build giao diện React (frontend/dist)..."
  (cd frontend && npm install && npm run build)
fi

echo ">>> Khởi chạy Tết Xưa — Sổ Tay Ghép Hạt Nhựa tại http://127.0.0.1:8000"
exec ".venv/bin/python" -m uvicorn api:app --host 127.0.0.1 --port 8000

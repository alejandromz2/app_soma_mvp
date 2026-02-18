#!/bin/bash
# APP SOMA - Inicia backend (NestJS) y frontend (Vite) y los detiene al salir (Ctrl+C)

set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  echo ""
  echo "Deteniendo servicios..."
  [ -n "$BACKEND_PID" ]  && kill "$BACKEND_PID"  2>/dev/null || true
  [ -n "$FRONTEND_PID" ] && kill "$FRONTEND_PID" 2>/dev/null || true
  exit 0
}

trap cleanup SIGINT SIGTERM EXIT

echo "Iniciando backend (http://localhost:3000)..."
cd "$ROOT/backend"
npm run start:dev &
BACKEND_PID=$!

echo "Esperando a que el backend esté listo..."
sleep 5

echo "Iniciando frontend (http://localhost:5173)..."
cd "$ROOT/frontend"
npm run dev &
FRONTEND_PID=$!

echo ""
echo "Backend:  http://localhost:3000/api"
echo "Frontend: http://localhost:5173"
echo "Swagger:  http://localhost:3000/api/docs"
echo ""
echo "Pulsa Ctrl+C para detener ambos."
wait

#!/bin/bash

# Confirma - Start All Services
# This script starts all required services for the Confirma application

echo "🚀 Starting Confirma Services..."
echo ""

# Check if services are already running
if pgrep -f "php artisan reverb:start" > /dev/null; then
    echo "⚠️  Reverb is already running"
else
    echo "📡 Starting Laravel Reverb WebSocket Server (Port 8080)..."
    cd /root/Confirma/backend
    nohup php artisan reverb:start --host=0.0.0.0 --port=8080 > /var/log/confirma-reverb.log 2>&1 &
    echo "✅ Reverb started (PID: $!)"
fi

if pgrep -f "php artisan serve" > /dev/null; then
    echo "⚠️  Laravel API is already running"
else
    echo "🔧 Starting Laravel Backend API (Port 8000)..."
    cd /root/Confirma/backend
    nohup php artisan serve --host=0.0.0.0 --port=8000 > /var/log/confirma-api.log 2>&1 &
    echo "✅ Laravel API started (PID: $!)"
fi

if pgrep -f "next-server.*3001" > /dev/null; then
    echo "⚠️  Next.js Frontend is already running"
else
    echo "🎨 Starting Next.js Frontend (Port 3001)..."
    cd /root/Confirma/frontend
    nohup npm run dev -- -p 3001 > /var/log/confirma-frontend.log 2>&1 &
    echo "✅ Frontend started (PID: $!)"
fi

echo ""
echo "============================================"
echo "✨ Confirma is now running!"
echo "============================================"
echo ""
echo "📱 Frontend: https://confirma.hbashkehayov.softart.work"
echo "🔧 Backend API: https://confirma.hbashkehayov.softart.work/api"
echo "📡 WebSocket: wss://confirma.hbashkehayov.softart.work/app/"
echo ""
echo "📊 Logs:"
echo "  - Reverb: tail -f /var/log/confirma-reverb.log"
echo "  - API: tail -f /var/log/confirma-api.log"
echo "  - Frontend: tail -f /var/log/confirma-frontend.log"
echo "  - Nginx: tail -f /var/log/nginx/confirma_error.log"
echo ""
echo "⏹️  To stop all services: pkill -f 'confirma|reverb|artisan serve'"

#!/bin/bash

# Start Reverb WebSocket Server for Confirma
# This script starts the Laravel Reverb server for real-time WebSocket functionality

cd /root/Confirma/backend

echo "🚀 Starting Laravel Reverb WebSocket Server..."
echo "📡 WebSocket will be available at ws://localhost:8080"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

php artisan reverb:start --host=0.0.0.0 --port=8080 --debug

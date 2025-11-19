#!/bin/bash

echo "=== CONFIRMA API TEST SUITE ==="
echo ""

# Test 1: Availability endpoint
echo "1. Testing GET /api/availability/2025-11-14..."
curl -s http://localhost:8000/api/availability/2025-11-14 | python3 -c "
import sys, json
data = json.load(sys.stdin)
print(f\"   Success: {data['success']} | Slots: {len(data['slots'])} | Date: {data['date']}\")
"
echo ""

# Test 2: Admin login
echo "2. Testing POST /api/admin/login..."
LOGIN_RESP=$(curl -s -X POST http://localhost:8000/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}')
TOKEN=$(echo $LOGIN_RESP | python3 -c "import sys, json; data=json.load(sys.stdin); print(data.get('token', 'FAILED'))")
echo "   Token: ${TOKEN:0:30}..."
echo ""

# Test 3: Get all bookings
echo "3. Testing GET /api/admin/bookings (protected)..."
curl -s http://localhost:8000/api/admin/bookings \
  -H "Accept: application/json" \
  -H "Authorization: Bearer $TOKEN" | python3 -c "
import sys, json
data = json.load(sys.stdin)
print(f\"   Bookings count: {len(data['bookings'])}\")
"
echo ""

# Test 4: Create booking
echo "4. Testing POST /api/bookings (13:00)..."
curl -s -X POST http://localhost:8000/api/bookings \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"start_time":"2025-11-14 13:00:00","user_name":"API Test User"}' | python3 -c "
import sys, json
data = json.load(sys.stdin)
if 'success' in data:
    print(f\"   Success: {data['success']} | Booking ID: {data['booking']['id']}\")
else:
    print(f\"   Error: {data.get('message', 'Unknown error')}\")
"
echo ""

# Test 5: Try booking blocked slot
echo "5. Testing blocked slot validation (15:00 - should FAIL)..."
curl -s -X POST http://localhost:8000/api/bookings \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"start_time":"2025-11-14 15:00:00","user_name":"Should Fail"}' | python3 -c "
import sys, json
data = json.load(sys.stdin)
if 'errors' in data:
    print(f\"   ✓ Correctly blocked: {data['message']}\")
else:
    print(f\"   ✗ FAILED - Booking was allowed!\")
"
echo ""

# Test 6: Webhook endpoint
echo "6. Testing POST /api/webhooks/booking..."
curl -s -X POST http://localhost:8000/api/webhooks/booking \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"start_time":"2025-11-14 16:00:00","user_name":"n8n Bot","source":"n8n"}' | python3 -c "
import sys, json
data = json.load(sys.stdin)
print(f\"   Success: {data['success']} | Source: {data['booking']['source']}\")
"
echo ""

# Test 7: Check availability shows correct statuses
echo "7. Testing availability shows all statuses correctly..."
curl -s http://localhost:8000/api/availability/2025-11-14 | python3 -c "
import sys, json
data = json.load(sys.stdin)
slots = data['slots']
available = [s for s in slots if s['status'] == 'available']
reserved = [s for s in slots if s['status'] == 'reserved']
blocked = [s for s in slots if s['status'] == 'blocked']
print(f\"   Available: {len(available)} | Reserved: {len(reserved)} | Blocked: {len(blocked)}\")
print(f\"   Reserved hours: {[s['hour'] for s in reserved]}\")
print(f\"   Blocked hours: {[s['hour'] for s in blocked]}\")
"
echo ""

echo "=== TEST SUITE COMPLETED ==="

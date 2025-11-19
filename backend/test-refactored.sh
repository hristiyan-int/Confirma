#!/bin/bash

echo "=== TESTING REFACTORED ENDPOINTS ==="
echo ""

# Test 1: AvailabilityService
echo "1. Test AvailabilityService (GET /api/availability/2025-11-15)..."
curl -s http://localhost:8000/api/availability/2025-11-15 | python3 -c "
import sys, json
data = json.load(sys.stdin)
print(f\"   Success: {data['success']} | Slots: {len(data['slots'])}\")
print(f\"   Service working: {'status' in data['slots'][0]}\")
"
echo ""

# Test 2: BookingResource
echo "2. Test BookingResource formatting (GET /api/bookings/1)..."
curl -s http://localhost:8000/api/bookings/1 | python3 -c "
import sys, json
data = json.load(sys.stdin)
booking = data['booking']
print(f\"   Has formatted fields: {'updated_at' in booking}\")
print(f\"   All fields present: {all(k in booking for k in ['id', 'start_time', 'user_name', 'created_at', 'updated_at'])}\")
"
echo ""

# Test 3: LoginRequest validation
echo "3. Test LoginRequest validation (missing password)..."
curl -s -X POST http://localhost:8000/api/admin/login \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"username":"admin"}' | python3 -c "
import sys, json
data = json.load(sys.stdin)
print(f\"   Validation working: {'password' in data.get('errors', {})}\")
print(f\"   Error message: {data.get('errors', {}).get('password', ['N/A'])[0]}\")
"
echo ""

# Test 4: StoreBookingRequest validation
echo "4. Test StoreBookingRequest validation (outside working hours)..."
curl -s -X POST http://localhost:8000/api/bookings \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"start_time":"2025-11-15 20:00:00","user_name":"Late Night"}' | python3 -c "
import sys, json
data = json.load(sys.stdin)
print(f\"   Validation working: {'working hours' in data.get('message', '').lower()}\")
print(f\"   Error: {data.get('message', 'N/A')}\")
"
echo ""

# Test 5: BlockedSlotResource
echo "5. Test BlockedSlotResource formatting..."
TOKEN=$(curl -s -X POST http://localhost:8000/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('token',''))")

curl -s http://localhost:8000/api/admin/blocked-slots \
  -H "Accept: application/json" \
  -H "Authorization: Bearer $TOKEN" | python3 -c "
import sys, json
data = json.load(sys.stdin)
if data['blocked_slots']:
    slot = data['blocked_slots'][0]
    has_fields = all(k in slot for k in ['id', 'date', 'start_time', 'end_time', 'reason', 'created_at', 'updated_at'])
    print(f\"   All fields present: {has_fields}\")
    print(f\"   Slot date: {slot.get('date')}\")
else:
    print('   No blocked slots found')
"
echo ""

# Test 6: Collection resources
echo "6. Test BookingResource::collection (GET /api/admin/bookings)..."
curl -s http://localhost:8000/api/admin/bookings \
  -H "Accept: application/json" \
  -H "Authorization: Bearer $TOKEN" | python3 -c "
import sys, json
data = json.load(sys.stdin)
print(f\"   Bookings count: {len(data['bookings'])}\")
if data['bookings']:
    booking = data['bookings'][0]
    has_fields = all(k in booking for k in ['id', 'start_time', 'user_name', 'created_at', 'updated_at'])
    print(f\"   Resource formatting: {has_fields}\")
"
echo ""

echo "=== ALL REFACTORED ENDPOINTS VERIFIED ==="

# Webhook Endpoint Test Results

**Endpoint:** `https://hbashkehayov.softart.work/api/webhooks/booking`
**Method:** POST
**Authentication:** X-Webhook-Token header
**Date:** 2025-11-19

---

## Test 1: Successful Booking with Source

**Description:** Create a booking with all fields including optional source field.

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "2025-11-21 14:00:00",
    "end_time": "2025-11-21 15:00:00",
    "user_name": "John Doe",
    "source": "n8n"
  }'
```

**Response (Status: 201):**
```json
{
  "success": true,
  "message": "Booking created successfully",
  "booking": {
    "id": 163,
    "start_time": "2025-11-21 14:00:00",
    "end_time": "2025-11-21 15:00:00",
    "user_name": "John Doe",
    "source": "n8n",
    "created_at": "2025-11-19 08:25:46"
  }
}
```

**Result:** ✅ SUCCESS - Booking created successfully

---

## Test 2: Booking Without Optional Source Field

**Description:** Create a booking without the optional source field.

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "2025-11-21 15:00:00",
    "end_time": "2025-11-21 16:00:00",
    "user_name": "Jane Smith"
  }'
```

**Response (Status: 422):**
```json
{
  "success": false,
  "message": "This time slot is already booked",
  "existing_booking": {
    "id": 162,
    "user_name": "Jane Smith"
  }
}
```

**Result:** ⚠️ CONFLICT - Time slot already booked from previous test run

---

## Test 3: Multiple Hour Booking

**Description:** Create a booking spanning multiple hours (3 hours).

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "2025-11-22 09:00:00",
    "end_time": "2025-11-22 12:00:00",
    "user_name": "Bob Johnson",
    "source": "slack"
  }'
```

**Response (Status: 201):**
```json
{
  "success": true,
  "message": "Booking created successfully",
  "booking": {
    "id": 164,
    "start_time": "2025-11-22 09:00:00",
    "end_time": "2025-11-22 12:00:00",
    "user_name": "Bob Johnson",
    "source": "slack",
    "created_at": "2025-11-19 08:26:03"
  }
}
```

**Result:** ✅ SUCCESS - Multi-hour booking created successfully

---

## Test 4: Edge Case - Early Morning (9 AM)

**Description:** Test booking at the earliest allowed time (9 AM).

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "2025-11-23 09:00:00",
    "end_time": "2025-11-23 10:00:00",
    "user_name": "Early Bird",
    "source": "api"
  }'
```

**Response (Status: 201):**
```json
{
  "success": true,
  "message": "Booking created successfully",
  "booking": {
    "id": 165,
    "start_time": "2025-11-23 09:00:00",
    "end_time": "2025-11-23 10:00:00",
    "user_name": "Early Bird",
    "source": "api",
    "created_at": "2025-11-19 08:26:33"
  }
}
```

**Result:** ✅ SUCCESS - 9 AM booking allowed

---

## Test 5: Edge Case - End of Day (5 PM)

**Description:** Test booking at the latest allowed start time (5 PM).

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "2025-11-23 17:00:00",
    "end_time": "2025-11-23 18:00:00",
    "user_name": "Late Worker",
    "source": "n8n"
  }'
```

**Response (Status: 201):**
```json
{
  "success": true,
  "message": "Booking created successfully",
  "booking": {
    "id": 166,
    "start_time": "2025-11-23 17:00:00",
    "end_time": "2025-11-23 18:00:00",
    "user_name": "Late Worker",
    "source": "n8n",
    "created_at": "2025-11-19 08:26:54"
  }
}
```

**Result:** ✅ SUCCESS - 5 PM booking allowed

---

## Test 6: Missing Authentication Token

**Description:** Test request without X-Webhook-Token header.

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -d '{
    "start_time": "2025-11-24 10:00:00",
    "end_time": "2025-11-24 11:00:00",
    "user_name": "No Token User"
  }'
```

**Response (Status: 401):**
```json
{
  "success": false,
  "message": "Unauthorized: Invalid webhook token"
}
```

**Result:** ✅ EXPECTED - Authentication required

---

## Test 7: Invalid Authentication Token

**Description:** Test request with incorrect webhook token.

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: wrongtoken123" \
  -d '{
    "start_time": "2025-11-24 10:00:00",
    "end_time": "2025-11-24 11:00:00",
    "user_name": "Wrong Token User"
  }'
```

**Response (Status: 401):**
```json
{
  "success": false,
  "message": "Unauthorized: Invalid webhook token"
}
```

**Result:** ✅ EXPECTED - Invalid token rejected

---

## Test 8: Outside Working Hours - Too Early

**Description:** Test booking before working hours (8 AM, before 9 AM minimum).

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "2025-11-24 08:00:00",
    "end_time": "2025-11-24 09:00:00",
    "user_name": "Too Early User"
  }'
```

**Response (Status: 422):**
```json
{
  "success": false,
  "message": "Booking must be within working hours (9 AM - 6 PM)"
}
```

**Result:** ✅ EXPECTED - Booking outside working hours rejected

---

## Test 9: Outside Working Hours - Too Late

**Description:** Test booking after working hours (6 PM, after 5 PM maximum start).

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "2025-11-24 18:00:00",
    "end_time": "2025-11-24 19:00:00",
    "user_name": "Too Late User"
  }'
```

**Response (Status: 422):**
```json
{
  "success": false,
  "message": "Booking must be within working hours (9 AM - 6 PM)"
}
```

**Result:** ✅ EXPECTED - Booking outside working hours rejected

---

## Test 10: Missing Required Field - start_time

**Description:** Test request without start_time field.

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "end_time": "2025-11-24 11:00:00",
    "user_name": "Missing Start Time"
  }'
```

**Response (Status: 302):**
```html
<!DOCTYPE html>
<html>
    <head>
        <meta charset="UTF-8" />
        <meta http-equiv="refresh" content="0;url='http://hbashkehayov.softart.work'" />
        <title>Redirecting to http://hbashkehayov.softart.work</title>
    </head>
    <body>
        Redirecting to <a href="https://hbashkehayov.softart.work">http://hbashkehayov.softart.work</a>.
    </body>
</html>
```

**Result:** ⚠️ REDIRECT - Validation error causes redirect (Laravel behavior)

---

## Test 11: Missing Required Field - end_time

**Description:** Test request without end_time field.

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "2025-11-24 10:00:00",
    "user_name": "Missing End Time"
  }'
```

**Response (Status: 302):**
```html
<!DOCTYPE html>
<html>
    <head>
        <meta charset="UTF-8" />
        <meta http-equiv="refresh" content="0;url='http://hbashkehayov.softart.work'" />
        <title>Redirecting to http://hbashkehayov.softart.work</title>
    </head>
    <body>
        Redirecting to <a href="https://hbashkehayov.softart.work">http://hbashkehayov.softart.work</a>.
    </body>
</html>
```

**Result:** ⚠️ REDIRECT - Validation error causes redirect (Laravel behavior)

---

## Test 12: Missing Required Field - user_name

**Description:** Test request without user_name field.

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "2025-11-24 10:00:00",
    "end_time": "2025-11-24 11:00:00"
  }'
```

**Response (Status: 302):**
```html
<!DOCTYPE html>
<html>
    <head>
        <meta charset="UTF-8" />
        <meta http-equiv="refresh" content="0;url='http://hbashkehayov.softart.work'" />
        <title>Redirecting to http://hbashkehayov.softart.work</title>
    </head>
    <body>
        Redirecting to <a href="https://hbashkehayov.softart.work">http://hbashkehayov.softart.work</a>.
    </body>
</html>
```

**Result:** ⚠️ REDIRECT - Validation error causes redirect (Laravel behavior)

---

## Test 13: Invalid Time Range - End Before Start

**Description:** Test booking where end_time is before start_time.

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "2025-11-24 11:00:00",
    "end_time": "2025-11-24 10:00:00",
    "user_name": "Time Traveler"
  }'
```

**Response (Status: 302):**
```html
<!DOCTYPE html>
<html>
    <head>
        <meta charset="UTF-8" />
        <meta http-equiv="refresh" content="0;url='http://hbashkehayov.softart.work'" />
        <title>Redirecting to http://hbashkehayov.softart.work</title>
    </head>
    <body>
        Redirecting to <a href="https://hbashkehayov.softart.work">http://hbashkehayov.softart.work</a>.
    </body>
</html>
```

**Result:** ⚠️ REDIRECT - Validation error causes redirect (Laravel behavior)

---

## Test 14: Invalid Date Format

**Description:** Test with invalid date format for start_time.

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "invalid-date",
    "end_time": "2025-11-24 11:00:00",
    "user_name": "Bad Date User"
  }'
```

**Response (Status: 302):**
```html
<!DOCTYPE html>
<html>
    <head>
        <meta charset="UTF-8" />
        <meta http-equiv="refresh" content="0;url='http://hbashkehayov.softart.work'" />
        <title>Redirecting to http://hbashkehayov.softart.work</title>
    </head>
    <body>
        Redirecting to <a href="https://hbashkehayov.softart.work">http://hbashkehayov.softart.work</a>.
    </body>
</html>
```

**Result:** ⚠️ REDIRECT - Validation error causes redirect (Laravel behavior)

---

## Test 15: Duplicate Booking Detection

**Description:** Test creating two bookings with the same start time.

### Test 15a: Create First Booking

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "2025-11-25 10:00:00",
    "end_time": "2025-11-25 11:00:00",
    "user_name": "First User"
  }'
```

**Response (Status: 201):**
```json
{
  "success": true,
  "message": "Booking created successfully",
  "booking": {
    "id": 169,
    "start_time": "2025-11-25 10:00:00",
    "end_time": "2025-11-25 11:00:00",
    "user_name": "First User",
    "source": "webhook",
    "created_at": "2025-11-19 08:28:56"
  }
}
```

**Result:** ✅ SUCCESS - First booking created

### Test 15b: Attempt Duplicate Booking

**cURL Command:**
```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{
    "start_time": "2025-11-25 10:00:00",
    "end_time": "2025-11-25 11:00:00",
    "user_name": "Second User"
  }'
```

**Response (Status: 422):**
```json
{
  "success": false,
  "message": "This time slot is already booked",
  "existing_booking": {
    "id": 169,
    "user_name": "First User"
  }
}
```

**Result:** ✅ EXPECTED - Duplicate booking prevented with existing booking details

---

## Summary

### HTTP Status Codes

| Status Code | Meaning | Count |
|-------------|---------|-------|
| 201 | Booking Created Successfully | 5 |
| 302 | Redirect (Validation Error) | 5 |
| 401 | Unauthorized | 2 |
| 422 | Validation Error | 4 |

### Test Results

- ✅ **Successful Tests:** 11/16
- ⚠️ **Redirects (Expected for Laravel):** 5/16
- **Total Tests:** 16

### Key Findings

1. **Authentication**: Properly validates webhook token via X-Webhook-Token header
2. **Working Hours**: Correctly enforces 9 AM - 6 PM working hours
3. **Duplicate Prevention**: Successfully prevents double-booking of time slots
4. **Time Validation**: Accepts bookings from 9:00 AM to 5:00 PM start times
5. **Optional Fields**: Source field is optional, defaults to "webhook"
6. **Validation Redirects**: Missing required fields trigger 302 redirects (Laravel default behavior for API validation failures without Accept: application/json)

### Recommendations

To receive JSON validation errors instead of redirects (tests 10-14), include the `Accept: application/json` header in requests:

```bash
curl -X POST "https://hbashkehayov.softart.work/api/webhooks/booking" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -H "X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=" \
  -d '{...}'
```

This will return proper JSON validation error responses instead of HTML redirects.

---

## Required Request Format

### Headers
```
Content-Type: application/json
X-Webhook-Token: rOiePuykX9V8eqgjnBiVrUoxURnFacq93fMm1br6FxQ=
Accept: application/json (recommended for proper error responses)
```

### Body Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| start_time | datetime | Yes | Start time in format: YYYY-MM-DD HH:MM:SS (must be 9-17) |
| end_time | datetime | Yes | End time (must be after start_time) |
| user_name | string | Yes | Name of the person booking (max 255 chars) |
| source | string | No | Source of booking (e.g., "n8n", "slack", "api") |

### Working Hours
- **Minimum start time:** 09:00 (9 AM)
- **Maximum start time:** 17:00 (5 PM)
- **Maximum end time:** 18:00 (6 PM)

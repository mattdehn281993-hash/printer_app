# 🖨️ Printer App Requirements

## Overview
This document outlines **ALL requirements** the  printer app must meet to work seamlessly with the FotoStudio AI main app.

---

## 📋 Table of Contents
1. [API Endpoints Required](#api-endpoints-required)
2. [Authentication & Security](#authentication--security)
3. [Data Structures](#data-structures)
4. [Database Access](#database-access)
5. [Status Update Flow](#status-update-flow)
6. [Error Handling](#error-handling)
7. [Environment Variables](#environment-variables)
8. [Response Formats](#response-formats)

---

## 1. API Endpoints Required

### 1.1 Receive New Order (REQUIRED)
**Endpoint**: `POST /api/orders`

**Purpose**: Main app sends new orders to printer app when a purchase is completed.

**Request Headers**:
```
Content-Type: application/json
Authorization: Bearer {PRINTER_APP_API_KEY}
```

**Request Body** (JSON):
```json
{
  "jobId": "WA-1234567890-ABC123",
  "upscaledImageUrl": "https://res.cloudinary.com/.../image.jpg",
  "originalImageUrl": "https://res.cloudinary.com/.../image.jpg",
  "deliveryDetails": {
    "name": "John Doe",
    "phone": "08012345678",
    "address": "123 Main Street",
    "city": "Lagos",
    "state": "Lagos State",
    "notes": "Call before delivery"
  },
  "frameSize": "12x12",
  "artworkName": "Modern Portrait",
  "creditsUsed": 5,
  "orderType": "wall_art",
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

**Expected Response** (200 OK):
```json
{
  "success": true,
  "message": "Order received successfully",
  "orderId": "internal-order-id",
  "jobId": "WA-1234567890-ABC123"
}
```

**Error Response** (400/500):
```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

**Requirements**:
- ✅ Must accept POST requests at `/api/orders`
- ✅ Must validate `jobId` (required, unique)
- ✅ Must validate `upscaledImageUrl` (required, valid URL)
- ✅ Must validate `deliveryDetails` (required object)
- ✅ Must store order in printer app database
- ✅ Must return 200 OK on success
- ✅ Must handle duplicate `jobId` (return 409 Conflict or ignore)
- ⚠️ **Note**: If this endpoint fails, main app will still save the order - printer app can fetch it later

---

### 1.2 Fetch Orders from Main App Database (OPTIONAL - FALLBACK)
**Endpoint**: `GET /api/main-app/orders/:jobId`

**Purpose**: If printer app missed an order notification, it can fetch directly from main app.

**How It Works**:
- Printer app calls main app's endpoint: `GET {MAIN_APP_URL}/api/print-job/:jobId`
- Main app endpoint already exists and returns order details

**Main App Endpoint**: `GET /api/print-job/:jobId` (in FotoStudio AI backend)

**Response from Main App**:
```json
{
  "job": {
    "id": "uuid",
    "job_id": "WA-1234567890-ABC123",
    "artwork_id": "uuid",
    "user_id": "uuid",
    "credits_used": 5,
    "original_image_url": "https://...",
    "upscaled_image_url": "https://...",
    "delivery_name": "John Doe",
    "delivery_phone": "08012345678",
    "delivery_address": "123 Main St",
    "delivery_city": "Lagos",
    "delivery_state": "Lagos State",
    "delivery_notes": "Call before delivery",
    "frame_size": "12x12",
    "status": "sent_to_printer",
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```

**Requirements**:
- ✅ Printer app should periodically check for missed orders (if needed)
- ✅ Use main app's `/api/print-job/:jobId` endpoint
- ✅ Handle authentication if required by main app

---

### 1.3 Update Order Status (REQUIRED)
**Endpoint**: `PUT /api/main-app/orders/:jobId/status`

**Purpose**: Printer app updates order status in main app when accepting/completing jobs.

**Request to Main App**:
```
PUT {MAIN_APP_URL}/api/print-job/:jobId/status
```

**Request Headers**:
```
Content-Type: application/json
Authorization: Bearer {MAIN_APP_API_KEY} (if required)
```

**Request Body**:
```json
{
  "status": "accepted" | "printed" | "shipped" | "delivered" | "cancelled",
  "printerId": "printer-uuid",
  "notes": "Optional status update notes"
}
```

**Valid Status Values**:
- `accepted` - Printer accepted the job
- `printed` - Order has been printed
- `shipped` - Order has been shipped
- `delivered` - Order has been delivered
- `cancelled` - Order was cancelled

**Main App Endpoint**: Already exists in FotoStudio AI backend
- Location: `PUT /api/print-job/:jobId/status` (line ~1967 in server.js)

**Requirements**:
- ✅ Printer app must call this endpoint when status changes
- ✅ Must send valid status from the list above
- ✅ Must include `printerId` for accepted orders
- ✅ Should handle errors gracefully (log, retry)

---

## 2. Authentication & Security

### 2.1 API Key Authentication
**From Main App → Printer App**:
- Main app sends: `Authorization: Bearer {PRINTER_APP_API_KEY}`
- Printer app must validate this key
- Store key in environment variable: `PRINTER_APP_API_KEY`

**From Printer App → Main App**:
- Printer app may need to authenticate when updating status
- Main app may require API key: `MAIN_APP_API_KEY` (if configured)

### 2.2 Printer Authentication (Internal to Printer App)
- Printer app should have its own authentication system
- Printers should login to printer app separately
- Printer app manages printer accounts internally
- No shared authentication with main app needed

**Requirements**:
- ✅ Validate `PRINTER_APP_API_KEY` on incoming requests
- ✅ Return 401 Unauthorized if key is invalid/missing
- ✅ Secure API key storage (environment variables)
- ✅ Use HTTPS for all API communication

---

## 3. Data Structures

### 3.1 Order Object Structure
Printer app should store orders with at minimum:

```typescript
interface Order {
  // From main app
  jobId: string;                    // Unique job identifier (e.g., "WA-1234567890-ABC123")
  upscaledImageUrl: string;         // High-quality image for printing
  originalImageUrl: string;         // Original image URL
  artworkName: string;              // Name of artwork/template
  frameSize: string | null;         // Frame size (e.g., "12x12")
  creditsUsed: number;              // Credits used for order
  orderType: string;                // "wall_art" | "frame_photo"
  createdAt: string;                // ISO timestamp
  
  // Delivery details
  deliveryDetails: {
    name: string;
    phone: string;
    address: string;
    city: string;
    state: string | null;
    notes: string | null;
  };
  
  // Printer app internal
  id?: string;                      // Internal order ID
  status: string;                   // Order status in printer app
  acceptedBy?: string;              // Printer ID who accepted
  acceptedAt?: string;              // When order was accepted
  printedAt?: string;               // When order was printed
  shippedAt?: string;               // When order was shipped
  deliveredAt?: string;             // When order was delivered
}
```

### 3.2 Printer Object Structure (Internal)
```typescript
interface Printer {
  id: string;                       // Printer UUID
  businessName: string;             // Business name
  email: string;                    // Contact email
  phone: string;                    // Contact phone
  citiesServed: string[];           // Cities this printer serves
  isActive: boolean;                // Is printer active
  // ... other printer-specific fields
}
```

**Requirements**:
- ✅ Store all order data received from main app
- ✅ Track order status internally
- ✅ Link orders to printers who accept them
- ✅ Store timestamps for status changes

---

## 4. Database Access

### 4.1 Option 1: Own Database (Recommended)
**Printer app maintains its own database**:
- Store orders received from main app
- Manage printer accounts
- Track order status internally
- Sync status back to main app via API

**Benefits**:
- ✅ Independent database
- ✅ No direct access to main app database needed
- ✅ Better security (separation of concerns)
- ✅ Can have printer-specific fields

**Requirements**:
- ✅ Create `orders` table with fields matching order structure
- ✅ Create `printers` table for printer accounts
- ✅ Create indexes on `jobId`, `status`, `city` for performance
- ✅ Handle database migrations

### 4.2 Option 2: Shared Database (Not Recommended)
**Printer app accesses main app's Supabase database**:
- Direct access to `wall_art_orders` table
- Can read/write order status
- Shares database with main app

**Requirements** (if using shared database):
- ✅ Use Supabase client with service role key
- ✅ Follow main app's database schema
- ✅ Respect RLS policies (or use service role to bypass)
- ⚠️ **Risk**: Tight coupling, security concerns

**Recommendation**: Use Option 1 (own database) for better separation.

---

## 5. Status Update Flow

### 5.1 Order Lifecycle
```
Main App                    Printer App
---------                   -----------
1. User purchases
   ↓
2. Order saved              Order received
   Status: sent_to_printer  Status: pending
   ↓
3. [Notification sent]  →   4. Order appears in dashboard
   ↓
                           5. Printer accepts order
                              Status: accepted
                              ↓
                           6. Update main app status
                              PUT /api/print-job/:jobId/status
                              ↓
                           7. Order printed
                              Status: printed
                              ↓
                           8. Update main app status
                              PUT /api/print-job/:jobId/status
                              ↓
                           9. Order shipped
                              Status: shipped
                              ↓
                           10. Update main app status
                               PUT /api/print-job/:jobId/status
                               ↓
                           11. Order delivered
                               Status: delivered
                               ↓
                           12. Update main app status
                                PUT /api/print-job/:jobId/status
```

### 5.2 Status Update Requirements
- ✅ Update status in printer app database immediately
- ✅ Call main app API to sync status
- ✅ Handle API failures (retry mechanism)
- ✅ Log all status changes
- ✅ Notify printer/admin when status changes

---

## 6. Error Handling

### 6.1 When Receiving Orders from Main App
**Scenarios**:
1. **Order already exists** (duplicate `jobId`)
   - Return 409 Conflict or 200 OK (idempotent)
   - Don't create duplicate order

2. **Invalid data**
   - Return 400 Bad Request
   - Include error message
   - Main app will log error but order is still saved

3. **Database error**
   - Return 500 Internal Server Error
   - Log error details
   - Main app will continue (order saved in main app)

4. **API key invalid**
   - Return 401 Unauthorized
   - Don't process order

### 6.2 When Updating Status in Main App
**Scenarios**:
1. **Main app API down**
   - Log error
   - Retry later (implement retry queue)
   - Don't fail order processing

2. **Invalid status**
   - Main app returns 400 Bad Request
   - Log error
   - Don't update printer app status (keep old status)

3. **Order not found**
   - Main app returns 404 Not Found
   - Log error
   - May indicate order was deleted/cancelled

**Requirements**:
- ✅ Implement retry mechanism for status updates
- ✅ Log all errors with context
- ✅ Don't block order processing on API failures
- ✅ Queue failed status updates for retry

---

## 7. Environment Variables

### 7.1 Printer App Environment Variables
```bash
# API Configuration
PORT=3000
NODE_ENV=production

# Database (if using own database)
DATABASE_URL=postgresql://...
# OR Supabase (if using shared database)
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=xxx

# Security
PRINTER_APP_API_KEY=your-secret-api-key-here
JWT_SECRET=your-jwt-secret-for-printer-auth

# Main App Integration
MAIN_APP_URL=https://api.fotostudio-ai.com
MAIN_APP_API_KEY=optional-if-main-app-requires-auth
```

### 7.2 Main App Environment Variables (for reference)
```bash
# Printer App Integration
PRINTER_APP_API_URL=https://printer-app.example.com
PRINTER_APP_API_KEY=your-secret-api-key-here
```

**Requirements**:
- ✅ Store all secrets in environment variables
- ✅ Never commit secrets to git
- ✅ Use different keys for development/production
- ✅ Validate all required env vars on startup

---

## 8. Response Formats

### 8.1 Success Responses
**Standard Success Response**:
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... }
}
```

### 8.2 Error Responses
**Standard Error Response**:
```json
{
  "success": false,
  "error": "Human-readable error message",
  "code": "ERROR_CODE",
  "details": { ... } // Optional additional details
}
```

**HTTP Status Codes**:
- `200 OK` - Success
- `201 Created` - Resource created
- `400 Bad Request` - Invalid request data
- `401 Unauthorized` - Authentication failed
- `404 Not Found` - Resource not found
- `409 Conflict` - Duplicate/resource conflict
- `500 Internal Server Error` - Server error

**Requirements**:
- ✅ Use consistent response format
- ✅ Include meaningful error messages
- ✅ Return appropriate HTTP status codes
- ✅ Include error codes for programmatic handling

---

## 9. Additional Features (Recommended)

### 9.1 Printer Dashboard
- List all orders (pending, accepted, in-progress, completed)
- Filter by status, city, date range
- Search by job ID, customer name
- View order details (images, delivery info, timeline)
- Accept/reject orders
- Update order status
- View statistics (total orders, revenue, etc.)

### 9.2 Printer Management
- Printer registration/login
- Profile management
- Cities served configuration
- Availability settings
- Notification preferences

### 9.3 Notifications
- Email/SMS notifications for new orders
- Status change notifications to customers (via main app)
- Admin notifications for issues

### 9.4 Reporting
- Daily/weekly/monthly reports
- Revenue tracking
- Order completion rates
- City-wise analytics

---

## 10. Testing Requirements

### 10.1 Integration Tests
- ✅ Test receiving orders from main app
- ✅ Test status update to main app
- ✅ Test error handling (API failures, invalid data)
- ✅ Test duplicate order handling
- ✅ Test retry mechanism

### 10.2 End-to-End Tests
- ✅ Complete order flow: receive → accept → print → ship → deliver
- ✅ Status sync between printer app and main app
- ✅ Error recovery scenarios

---

## 11. Summary Checklist

### Must Have (Critical)
- [ ] `POST /api/orders` endpoint to receive orders
- [ ] API key authentication
- [ ] Order storage (database)
- [ ] Status update endpoint to main app (`PUT /api/print-job/:jobId/status`)
- [ ] Error handling and logging
- [ ] Retry mechanism for failed status updates

### Should Have (Important)
- [ ] Printer authentication system
- [ ] Printer dashboard UI
- [ ] Order listing/filtering
- [ ] Accept/reject order functionality
- [ ] Status tracking and history

### Nice to Have (Optional)
- [ ] Email/SMS notifications
- [ ] Reporting/analytics
- [ ] Mobile app for printers
- [ ] Real-time updates (WebSocket)

---

## 12. Quick Start Integration

### Step 1: Set up Printer App
1. Create new Node.js/Express app (or your preferred stack)
2. Set up database (PostgreSQL/MySQL/MongoDB)
3. Create `orders` table
4. Set up environment variables

### Step 2: Implement Core Endpoints
1. `POST /api/orders` - Receive orders
2. `GET /api/orders` - List orders (for dashboard)
3. `PUT /api/orders/:jobId/status` - Update order status (internal)
4. Integration with main app status update API

### Step 3: Test Integration
1. Configure `PRINTER_APP_API_URL` in main app
2. Make a test purchase in main app
3. Verify order appears in printer app
4. Accept order in printer app
5. Verify status updates in main app

### Step 4: Build UI
1. Printer login/dashboard
2. Order listing
3. Order details view
4. Status update interface

---

## 13. Support & Questions

If you need clarification on any requirement, refer to:
- Main app code: `backend/server.js` (lines 1878-1965)
- Main app endpoint: `GET /api/print-job/:jobId`
- Main app status update: `PUT /api/print-job/:jobId/status`

For database schema reference:
- `wall_art_orders_table.sql`
- `update_order_status_enum.sql`

---

**Last Updated**: 2024-01-15
**Version**: 1.0


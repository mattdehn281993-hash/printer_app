# Backend API Documentation
## Creators & Printers App Integration

This document outlines all the backend API endpoints required for the Creators and Printers applications to communicate with the main FotoStudio AI backend.

---

## Table of Contents
1. [Base Configuration](#base-configuration)
2. [Authentication](#authentication)
3. [Printer Endpoints](#printer-endpoints)
4. [Creator Endpoints](#creator-endpoints)
5. [Admin Endpoints](#admin-endpoints)
6. [Error Handling](#error-handling)
7. [Data Types](#data-types)

---

## Base Configuration

### Base URL
- **Development**: `http://localhost:4000`
- **Production**: Set via environment variable `VITE_API_BASE_URL`

### Headers
All authenticated requests require:
```
Authorization: Bearer {supabase_access_token}
Content-Type: application/json
```

For multipart/form-data requests (file uploads):
```
Authorization: Bearer {supabase_access_token}
Content-Type: multipart/form-data
```

### CORS
The backend should allow requests from:
- `http://localhost:5173` (Vite dev server)
- `http://localhost:3000` (React dev server)
- `http://localhost:4173` (Vite preview)
- Production domains (add as needed)

---

## Authentication

### Overview
Both Creators and Printers use **Supabase Authentication**. The frontend handles authentication directly with Supabase, and the backend validates the JWT token from the `Authorization` header.

### Token Verification
```javascript
// Verify token with Supabase
const { data: { user }, error } = await supabase.auth.getUser(token);
```

### Authentication Flow
1. Frontend authenticates with Supabase Auth
2. Frontend receives `access_token` from Supabase session
3. Frontend includes `Authorization: Bearer {access_token}` in API requests
4. Backend verifies token with Supabase
5. Backend checks user role (printer/creator) in respective tables

---

## Printer Endpoints

### 1. Get Available Jobs
**GET** `/api/printer/jobs`

**Description**: Returns all available print jobs. If printer is authenticated, filters by cities served.

**Authentication**: Optional (if authenticated, filters by cities)

**Query Parameters**: None

**Response** (200 OK):
```json
{
  "jobs": [
    {
      "id": "uuid",
      "job_id": "WA-1234567890-ABC123",
      "artwork_name": "Modern Portrait",
      "frame_size": "12x12",
      "price_naira": 3500,
      "preview_image_url": "https://cloudinary.com/...",
      "upscaled_image_url": "https://cloudinary.com/...",
      "delivery_city": "Lagos",
      "delivery_address": "123 Main St",
      "delivery_state": "Lagos State",
      "created_at": "2024-01-01T00:00:00Z",
      "can_accept": true
    }
  ],
  "total": 10,
  "filtered": false
}
```

**Error Response** (500):
```json
{
  "error": "Failed to fetch jobs",
  "details": "Error message"
}
```

---

### 2. Get Printer Statistics
**GET** `/api/printer/stats`

**Description**: Returns statistics for the authenticated printer.

**Authentication**: Required

**Response** (200 OK):
```json
{
  "stats": {
    "total_received": 25,
    "pending": 5,
    "delivered": 18,
    "total_revenue_naira": 87500
  }
}
```

**Error Response** (401):
```json
{
  "error": "Printer authentication required"
}
```

**Error Response** (500):
```json
{
  "error": "Failed to fetch statistics",
  "details": "Error message"
}
```

---

### 3. Get Printer Settings
**GET** `/api/printer/settings`

**Description**: Returns current settings for the authenticated printer.

**Authentication**: Required

**Response** (200 OK):
```json
{
  "settings": {
    "business_name": "Print Shop Name",
    "email": "printer@example.com",
    "phone": "+234 123 456 7890",
    "cities_served": ["Lagos", "Abuja", "Port Harcourt"],
    "base_price_per_sqft": 150.00,
    "print_sizes": ["12x12", "16x16", "24x24"],
    "offers": "Special discount for bulk orders"
  }
}
```

**Error Response** (401):
```json
{
  "error": "Printer authentication required"
}
```

**Error Response** (500):
```json
{
  "error": "Failed to fetch settings",
  "details": "Error message"
}
```

---

### 4. Update Printer Settings
**PUT** `/api/printer/settings`

**Description**: Updates settings for the authenticated printer.

**Authentication**: Required

**Request Body**:
```json
{
  "base_price_per_sqft": 150.00,
  "print_sizes": ["12x12", "16x16", "24x24"],
  "offers": "Special discount for bulk orders",
  "cities_served": ["Lagos", "Abuja", "Port Harcourt"]
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Settings updated successfully"
}
```

**Error Response** (400):
```json
{
  "error": "Validation error",
  "details": "base_price_per_sqft must be a positive number"
}
```

**Error Response** (401):
```json
{
  "error": "Printer authentication required"
}
```

**Error Response** (500):
```json
{
  "error": "Failed to update settings",
  "details": "Error message"
}
```

---

### 5. Accept Print Job
**POST** `/api/print-job/:jobId/accept`

**Description**: Accepts a print job. Only the first printer to accept wins (race condition handled).

**Authentication**: Required

**URL Parameters**:
- `jobId` (string): The job_id (e.g., "WA-1234567890-ABC123")

**Request Body**:
```json
{}
```

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Job accepted successfully",
  "job": {
    "id": "uuid",
    "job_id": "WA-1234567890-ABC123",
    "status": "accepted",
    "accepted_by_printer_id": "printer-uuid",
    "acceptance_timestamp": "2024-01-01T12:00:00Z"
  }
}
```

**Error Response** (400):
```json
{
  "error": "Job already accepted",
  "details": "This job has been accepted by another printer"
}
```

**Error Response** (404):
```json
{
  "error": "Job not found"
}
```

**Error Response** (401):
```json
{
  "error": "Printer authentication required"
}
```

**Error Response** (500):
```json
{
  "error": "Failed to accept job",
  "details": "Error message"
}
```

---

## Creator Endpoints

### 1. Get Creator Profile
**GET** `/api/creators/me`

**Description**: Returns the authenticated creator's profile information.

**Authentication**: Required

**Response** (200 OK):
```json
{
  "creator": {
    "id": "uuid",
    "name": "Creator Name",
    "email": "creator@example.com",
    "bio": "I create amazing AI prompts",
    "website": "https://creator.com",
    "approval_status": "approved",
    "is_approved": true,
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

**Error Response** (401):
```json
{
  "error": "Creator authentication required"
}
```

**Error Response** (404):
```json
{
  "error": "Creator profile not found"
}
```

---

### 2. Get Creator Statistics
**GET** `/api/creators/stats`

**Description**: Returns statistics for the authenticated creator.

**Authentication**: Required

**Response** (200 OK):
```json
{
  "stats": {
    "total_packs": 5,
    "total_templates": 23,
    "account_status": "approved"
  }
}
```

**Error Response** (401):
```json
{
  "error": "Creator authentication required"
}
```

---

### 3. Get All Occasions
**GET** `/api/occasions`

**Description**: Returns all available occasions for prompt packs.

**Authentication**: Not required (public)

**Response** (200 OK):
```json
{
  "occasions": [
    {
      "id": "uuid",
      "name": "Wedding",
      "description": "Wedding-related prompts"
    },
    {
      "id": "uuid",
      "name": "Birthday",
      "description": "Birthday celebration prompts"
    }
  ]
}
```

---

### 4. Create New Occasion
**POST** `/api/occasions`

**Description**: Creates a new occasion (admin/creator only).

**Authentication**: Required

**Request Body**:
```json
{
  "name": "Graduation",
  "description": "Graduation celebration prompts" // optional
}
```

**Response** (201 Created):
```json
{
  "success": true,
  "occasion": {
    "id": "uuid",
    "name": "Graduation",
    "description": "Graduation celebration prompts",
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

**Error Response** (400):
```json
{
  "error": "Occasion name already exists"
}
```

---

### 5. Get Creator's Packs
**GET** `/api/creators/packs`

**Description**: Returns all prompt packs created by the authenticated creator.

**Authentication**: Required

**Response** (200 OK):
```json
{
  "packs": [
    {
      "id": "uuid",
      "name": "Wedding Portrait Pack",
      "occasion_id": "uuid",
      "occasion_name": "Wedding",
      "gender": "female",
      "template_count": 5,
      "created_at": "2024-01-01T00:00:00Z"
    }
  ]
}
```

**Error Response** (401):
```json
{
  "error": "Creator authentication required"
}
```

---

### 6. Create New Pack
**POST** `/api/creators/packs`

**Description**: Creates a new prompt pack for the authenticated creator.

**Authentication**: Required (creator must be approved)

**Request Body**:
```json
{
  "occasion_id": "uuid",
  "gender": "female",
  "name": "Wedding Portrait Pack",
  "description": "Beautiful wedding portrait prompts"
}
```

**Response** (201 Created):
```json
{
  "success": true,
  "pack": {
    "id": "uuid",
    "name": "Wedding Portrait Pack",
    "occasion_id": "uuid",
    "gender": "female",
    "description": "Beautiful wedding portrait prompts",
    "creator_id": "uuid",
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

**Error Response** (403):
```json
{
  "error": "Creator account not approved",
  "details": "Your account must be approved before creating packs"
}
```

**Error Response** (400):
```json
{
  "error": "Validation error",
  "details": "Occasion ID is required"
}
```

---

### 7. Update Pack
**PUT** `/api/creators/packs/:packId`

**Description**: Updates a pack's name and description. Only the creator who owns the pack can update it.

**Authentication**: Required

**URL Parameters**:
- `packId` (string): UUID of the pack

**Request Body**:
```json
{
  "name": "Updated Pack Name",
  "description": "Updated description"
}
```

**Response** (200 OK):
```json
{
  "success": true,
  "pack": {
    "id": "uuid",
    "name": "Updated Pack Name",
    "description": "Updated description",
    "updated_at": "2024-01-01T12:00:00Z"
  }
}
```

**Error Response** (403):
```json
{
  "error": "Not authorized to update this pack"
}
```

**Error Response** (404):
```json
{
  "error": "Pack not found"
}
```

---

### 8. Delete Pack
**DELETE** `/api/creators/packs/:packId`

**Description**: Deletes a pack. Only allowed if the pack has no templates or is empty.

**Authentication**: Required

**URL Parameters**:
- `packId` (string): UUID of the pack

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Pack deleted successfully"
}
```

**Error Response** (400):
```json
{
  "error": "Cannot delete pack with templates",
  "details": "Please delete all templates first"
}
```

**Error Response** (403):
```json
{
  "error": "Not authorized to delete this pack"
}
```

---

### 9. Get Pack Templates
**GET** `/api/creators/packs/:packId/templates`

**Description**: Returns all templates in a specific pack.

**Authentication**: Required

**URL Parameters**:
- `packId` (string): UUID of the pack

**Response** (200 OK):
```json
{
  "templates": [
    {
      "id": "uuid",
      "name": "Elegant Bride",
      "category": "pack",
      "gender": "female",
      "sample_image_url": "https://supabase.co/storage/...",
      "created_at": "2024-01-01T00:00:00Z"
    }
  ]
}
```

**Error Response** (403):
```json
{
  "error": "Not authorized to view this pack"
}
```

**Error Response** (404):
```json
{
  "error": "Pack not found"
}
```

---

### 10. Create Template
**POST** `/api/creators/templates`

**Description**: Creates a new template with image upload. Image is uploaded to Supabase Storage.

**Authentication**: Required (creator must be approved)

**Content-Type**: `multipart/form-data`

**Request Body** (FormData):
```
prompt_pack_id: "uuid"
name: "Elegant Bride"
description: "Beautiful bride portrait" (optional)
base_prompt: "A beautiful bride in elegant wedding dress..."
props: "{\"dress_color\": \"string\", \"bouquet_type\": \"string\"}" (JSON string)
category: "pack" | "trending"
gender: "male" | "female"
image: File (image file)
```

**Response** (201 Created):
```json
{
  "success": true,
  "template": {
    "id": "uuid",
    "name": "Elegant Bride",
    "prompt_pack_id": "uuid",
    "base_prompt": "A beautiful bride...",
    "props": {
      "dress_color": "string",
      "bouquet_type": "string"
    },
    "category": "pack",
    "gender": "female",
    "sample_image_url": "https://supabase.co/storage/...",
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

**Error Response** (400):
```json
{
  "error": "Validation error",
  "details": "Image file is required"
}
```

**Error Response** (403):
```json
{
  "error": "Creator account not approved"
}
```

**Error Response** (500):
```json
{
  "error": "Failed to upload image",
  "details": "Storage error message"
}
```

---

### 11. Update Template
**PUT** `/api/creators/templates/:templateId`

**Description**: Updates a template's details. Image can be optionally updated.

**Authentication**: Required

**URL Parameters**:
- `templateId` (string): UUID of the template

**Content-Type**: `multipart/form-data` (if image is included) or `application/json`

**Request Body** (JSON or FormData):
```json
{
  "name": "Updated Template Name",
  "description": "Updated description",
  "base_prompt": "Updated prompt...",
  "props": "{\"updated\": \"props\"}",
  "category": "pack",
  "gender": "female"
}
```

**If image is included, use FormData with `image` field.**

**Response** (200 OK):
```json
{
  "success": true,
  "template": {
    "id": "uuid",
    "name": "Updated Template Name",
    "updated_at": "2024-01-01T12:00:00Z"
  }
}
```

**Error Response** (403):
```json
{
  "error": "Not authorized to update this template"
}
```

---

### 12. Delete Template
**DELETE** `/api/creators/templates/:templateId`

**Description**: Deletes a template. Also removes the image from Supabase Storage.

**Authentication**: Required

**URL Parameters**:
- `templateId` (string): UUID of the template

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Template deleted successfully"
}
```

**Error Response** (403):
```json
{
  "error": "Not authorized to delete this template"
}
```

**Error Response** (404):
```json
{
  "error": "Template not found"
}
```

---

## Admin Endpoints

### 1. Get Pending Creators
**GET** `/api/admin/creators/pending`

**Description**: Returns all creators with pending approval status.

**Authentication**: Required (admin only)

**Response** (200 OK):
```json
{
  "creators": [
    {
      "id": "uuid",
      "name": "Creator Name",
      "email": "creator@example.com",
      "bio": "Bio text",
      "website": "https://creator.com",
      "approval_status": "pending",
      "is_approved": false,
      "created_at": "2024-01-01T00:00:00Z",
      "packs_count": 0
    }
  ]
}
```

**Error Response** (403):
```json
{
  "error": "Admin access required"
}
```

---

### 2. Approve Creator
**POST** `/api/admin/creators/:creatorId/approve`

**Description**: Approves a creator account.

**Authentication**: Required (admin only)

**URL Parameters**:
- `creatorId` (string): UUID of the creator

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Creator approved successfully",
  "creator": {
    "id": "uuid",
    "approval_status": "approved",
    "is_approved": true
  }
}
```

**Error Response** (403):
```json
{
  "error": "Admin access required"
}
```

**Error Response** (404):
```json
{
  "error": "Creator not found"
}
```

---

### 3. Reject Creator
**POST** `/api/admin/creators/:creatorId/reject`

**Description**: Rejects a creator account.

**Authentication**: Required (admin only)

**URL Parameters**:
- `creatorId` (string): UUID of the creator

**Response** (200 OK):
```json
{
  "success": true,
  "message": "Creator rejected",
  "creator": {
    "id": "uuid",
    "approval_status": "rejected",
    "is_approved": false
  }
}
```

**Error Response** (403):
```json
{
  "error": "Admin access required"
}
```

---

## Error Handling

### Standard Error Response Format
All errors follow this structure:
```json
{
  "error": "Error message",
  "details": "Detailed error message or stack trace (development only)"
}
```

### HTTP Status Codes
- **200 OK**: Request successful
- **201 Created**: Resource created successfully
- **400 Bad Request**: Validation error or invalid input
- **401 Unauthorized**: Authentication required or invalid token
- **403 Forbidden**: Not authorized to perform action
- **404 Not Found**: Resource not found
- **500 Internal Server Error**: Server error

### Authentication Errors
When authentication fails:
1. Return `401 Unauthorized`
2. Include error message: `"Authentication required"` or `"Invalid or expired token"`
3. Frontend should redirect to login

### Validation Errors
When validation fails:
1. Return `400 Bad Request`
2. Include specific field errors in `details`
3. Example:
```json
{
  "error": "Validation error",
  "details": {
    "occasion_id": "Occasion ID is required",
    "name": "Name must be at least 3 characters"
  }
}
```

---

## Data Types

### Printer
```typescript
interface Printer {
  id: string;                    // UUID
  user_id: string;               // UUID (references auth.users)
  business_name: string;
  email: string;
  phone?: string;
  cities_served: string[];        // Array of city names
  is_active: boolean;
  base_price_per_sqft?: number;  // Decimal
  print_sizes?: string[];        // Array of sizes like ["12x12", "16x16"]
  offers?: string;               // Text description
  created_at: string;            // ISO 8601 timestamp
  updated_at: string;            // ISO 8601 timestamp
}
```

### Creator
```typescript
interface Creator {
  id: string;                    // UUID
  user_id: string;               // UUID (references auth.users)
  name: string;
  email: string;
  bio?: string;
  website?: string;
  approval_status: "pending" | "approved" | "rejected";
  is_approved: boolean;
  created_at: string;            // ISO 8601 timestamp
  updated_at: string;            // ISO 8601 timestamp
}
```

### Job
```typescript
interface Job {
  id: string;                    // UUID
  job_id: string;               // Format: "WA-{timestamp}-{random}"
  artwork_name: string;
  frame_size?: string;
  price_naira: number;
  preview_image_url: string;
  upscaled_image_url: string;
  delivery_city: string;
  delivery_address: string;
  delivery_state?: string;
  created_at: string;            // ISO 8601 timestamp
  can_accept: boolean;
}
```

### Pack
```typescript
interface Pack {
  id: string;                   // UUID
  name: string;
  occasion_id: string;          // UUID
  occasion_name: string;
  gender: "male" | "female" | "unisex";
  template_count: number;
  creator_id?: string;          // UUID (nullable)
  created_by: "admin" | "creator";
  created_at: string;           // ISO 8601 timestamp
}
```

### Template
```typescript
interface Template {
  id: string;                   // UUID
  name: string;
  prompt_pack_id: string;       // UUID
  base_prompt: string;
  props: Record<string, any>;   // JSON object
  category: "pack" | "trending";
  gender: "male" | "female" | "unisex";
  sample_image_url: string;
  creator_id?: string;          // UUID (nullable)
  created_by: "admin" | "creator";
  created_at: string;           // ISO 8601 timestamp
}
```

---

## Implementation Notes

### Database Tables Required

1. **printers**
   - See `printers_table.sql` for schema
   - Must have `user_id` linking to `auth.users`
   - Must have `base_price_per_sqft`, `print_sizes`, `cities_served`, `offers` columns

2. **creators**
   - See `creators_table.sql` for schema
   - Must have `user_id` linking to `auth.users`
   - Must have `approval_status` and `is_approved` columns

3. **prompt_packs**
   - Must have `creator_id` column (nullable, references creators)
   - Must have `created_by` column (enum: 'admin' | 'creator')

4. **prompt_templates**
   - Must have `creator_id` column (nullable, references creators)
   - Must have `created_by` column (enum: 'admin' | 'creator')

5. **occasions**
   - Standard table with `id`, `name`, `description`

6. **wall_art_orders**
   - Already exists
   - Must have `status` enum with values: `pending_acceptance`, `accepted`, `printed`, `shipped`, `delivered`
   - Must have `accepted_by_printer_id` column

### Authentication Middleware

Create middleware functions to verify:
1. **verifyPrinterAuth(req)**: Verifies token and checks if user is an active printer
2. **verifyCreatorAuth(req)**: Verifies token and checks if user is an approved creator
3. **verifyAdminAuth(req)**: Verifies token and checks if user is an admin

### Image Upload

For creator template images:
1. Upload to Supabase Storage bucket (e.g., `template-images`)
2. Generate public URL
3. Store URL in database
4. On delete, remove file from storage

### Race Condition Handling

For job acceptance:
1. Use database transaction with `SELECT FOR UPDATE`
2. Check if job is still `pending_acceptance`
3. Update atomically
4. Return success only if update succeeded

### City Filtering

For printer jobs:
- If printer is authenticated AND has `cities_served` array:
  - Filter jobs by `delivery_city IN (cities_served)`
- If not authenticated:
  - Return all pending jobs

---

## Testing Checklist

### Printer Endpoints
- [ ] GET `/api/printer/jobs` without auth (returns all jobs)
- [ ] GET `/api/printer/jobs` with auth (filters by cities)
- [ ] GET `/api/printer/stats` with valid printer token
- [ ] GET `/api/printer/stats` without token (401)
- [ ] GET `/api/printer/settings` with valid printer token
- [ ] PUT `/api/printer/settings` with valid data
- [ ] POST `/api/print-job/:jobId/accept` successful acceptance
- [ ] POST `/api/print-job/:jobId/accept` race condition (job already taken)

### Creator Endpoints
- [ ] GET `/api/creators/me` with valid creator token
- [ ] GET `/api/creators/stats` with valid creator token
- [ ] GET `/api/occasions` (public, no auth)
- [ ] POST `/api/occasions` with valid creator token
- [ ] GET `/api/creators/packs` returns only creator's packs
- [ ] POST `/api/creators/packs` with approved creator
- [ ] POST `/api/creators/packs` with pending creator (403)
- [ ] POST `/api/creators/templates` with image upload
- [ ] PUT `/api/creators/packs/:packId` with owner
- [ ] PUT `/api/creators/packs/:packId` with non-owner (403)
- [ ] DELETE `/api/creators/packs/:packId` with templates (400)
- [ ] DELETE `/api/creators/templates/:templateId` removes image

### Admin Endpoints
- [ ] GET `/api/admin/creators/pending` with admin token
- [ ] GET `/api/admin/creators/pending` with non-admin (403)
- [ ] POST `/api/admin/creators/:creatorId/approve` successful
- [ ] POST `/api/admin/creators/:creatorId/reject` successful

---

## Next Steps

1. **Implement Authentication Middleware**
   - Create `verifyPrinterAuth`, `verifyCreatorAuth`, `verifyAdminAuth` functions
   - Use Supabase JWT verification

2. **Implement Printer Endpoints**
   - Uncomment and update existing printer endpoints in `server.js`
   - Add city filtering logic
   - Implement race condition handling for job acceptance

3. **Implement Creator Endpoints**
   - Create all creator endpoints
   - Implement image upload to Supabase Storage
   - Add approval status checks

4. **Implement Admin Endpoints**
   - Create admin endpoints for creator approval
   - Add admin role verification

5. **Update Database**
   - Run migrations to add `creator_id` and `created_by` columns
   - Ensure all required columns exist

6. **Test Integration**
   - Test all endpoints with Postman/Thunder Client
   - Verify authentication flow
   - Test error handling

7. **Deploy**
   - Update CORS settings for production
   - Set environment variables
   - Test in production environment

---

**Last Updated**: 2024-01-01
**Version**: 1.0.0


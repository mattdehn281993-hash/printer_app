# API Response Requirements Summary
## What the Frontend Expects Back

This document summarizes what the **Creators/Printers frontend app** expects to receive from the backend API. Use this as a quick reference when implementing endpoints.

---

## Printer Endpoints

### 1. GET `/api/printer/jobs`

**Expected Response:**
```json
{
  "jobs": [
    {
      "id": "uuid",                    // Required
      "job_id": "WA-1234567890-ABC",   // Required (string)
      "artwork_name": "Portrait",       // Required (string)
      "frame_size": "12x12",            // Required (string | null)
      "price_naira": 3500,              // Required (number)
      "preview_image_url": "https://...", // Required (string)
      "upscaled_image_url": "https://...", // Required (string)
      "delivery_city": "Lagos",          // Required (string)
      "delivery_address": "123 Main St", // Required (string)
      "delivery_state": "Lagos State",   // Required (string | null)
      "created_at": "2024-01-01T00:00:00Z", // Required (ISO string)
      "can_accept": true                 // Required (boolean)
    }
  ]
}
```

**Notes:**
- `jobs` array can be empty `[]`
- All fields in each job object are required
- `frame_size` and `delivery_state` can be `null`
- `can_accept` should be `true` if status is `pending_acceptance`

---

### 2. GET `/api/printer/stats`

**Expected Response:**
```json
{
  "stats": {
    "total_received": 25,        // Required (number, can be 0)
    "pending": 5,                 // Required (number, can be 0)
    "delivered": 18,              // Required (number, can be 0)
    "total_revenue_naira": 87500  // Required (number, can be 0)
  }
}
```

**Notes:**
- All stats are numbers (integers)
- Can be 0 if no jobs exist
- `total_revenue_naira` should be calculated from credits × 700 (or actual price)

---

### 3. GET `/api/printer/settings`

**Expected Response:**
```json
{
  "settings": {
    "business_name": "Print Shop",           // Required (string)
    "email": "printer@example.com",          // Required (string)
    "phone": "+234 123 456 7890",            // Required (string, can be empty)
    "cities_served": ["Lagos", "Abuja"],     // Required (array of strings)
    "base_price_per_sqft": 150.00,           // Required (number)
    "print_sizes": ["12x12", "16x16"],       // Required (array of strings)
    "offers": "Special discount"             // Required (string, can be empty)
  }
}
```

**Notes:**
- `cities_served` is always an array (can be empty `[]`)
- `print_sizes` is always an array (can be empty `[]`)
- `phone` and `offers` can be empty strings `""`

---

### 4. PUT `/api/printer/settings`

**Expected Response:**
```json
{
  "success": true,
  "message": "Settings updated successfully"
}
```

**OR** (frontend will handle either):
```json
{
  "message": "Settings updated successfully"
}
```

**Notes:**
- Frontend shows success message to user
- Any 200 status code is treated as success

---

### 5. POST `/api/print-job/:jobId/accept`

**Expected Response (Success):**
```json
{
  "success": true,
  "message": "Job accepted successfully"
}
```

**OR:**
```json
{
  "message": "Job accepted successfully"
}
```

**Error Response (Job Already Taken):**
```json
{
  "error": "Job already accepted",
  "details": "This job has been accepted by another printer"
}
```

**Status Code:** 400

---

## Creator Endpoints

### 1. GET `/api/creators/me`

**Expected Response:**
```json
{
  "creator": {
    "id": "uuid",                    // Required
    "name": "Creator Name",          // Required (string)
    "email": "creator@example.com",  // Required (string)
    "bio": "Bio text",               // Required (string | null)
    "website": "https://...",        // Required (string | null)
    "approval_status": "approved",   // Required: "pending" | "approved" | "rejected"
    "is_approved": true,             // Required (boolean)
    "created_at": "2024-01-01T00:00:00Z" // Required (ISO string)
  }
}
```

**Notes:**
- `bio` and `website` can be `null` or empty strings
- Frontend checks `is_approved` to enable/disable features

---

### 2. GET `/api/creators/stats`

**Expected Response:**
```json
{
  "stats": {
    "total_packs": 5,                // Required (number)
    "total_templates": 23,            // Required (number)
    "account_status": "approved"      // Required: "pending" | "approved" | "rejected"
  }
}
```

**Notes:**
- Numbers can be 0
- `account_status` matches `approval_status` from creator profile

---

### 3. GET `/api/occasions`

**Expected Response:**
```json
{
  "occasions": [
    {
      "id": "uuid",                   // Required
      "name": "Wedding",              // Required (string)
      "description": "Wedding prompts" // Optional (string | null)
    }
  ]
}
```

**Notes:**
- Array can be empty `[]`
- `description` can be `null` or omitted

---

### 4. POST `/api/occasions`

**Expected Response:**
```json
{
  "success": true,
  "occasion": {
    "id": "uuid",
    "name": "Graduation",
    "description": "Graduation prompts",
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

**Notes:**
- Frontend will use the returned `occasion` to update the list
- Status code should be 201 Created

---

### 5. GET `/api/creators/packs`

**Expected Response:**
```json
{
  "packs": [
    {
      "id": "uuid",                   // Required
      "name": "Wedding Pack",         // Required (string)
      "occasion_id": "uuid",          // Required
      "occasion_name": "Wedding",     // Required (string)
      "gender": "female",             // Required: "male" | "female" | "unisex"
      "template_count": 5,            // Required (number)
      "created_at": "2024-01-01T00:00:00Z" // Required (ISO string)
    }
  ]
}
```

**Notes:**
- Array can be empty `[]` (new creators)
- `template_count` can be 0
- `occasion_name` is required (frontend displays it)

---

### 6. POST `/api/creators/packs`

**Expected Response:**
```json
{
  "success": true,
  "pack": {
    "id": "uuid",
    "name": "Wedding Pack",
    "occasion_id": "uuid",
    "gender": "female",
    "description": "Description text",
    "creator_id": "uuid",
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

**Notes:**
- Frontend will add the new pack to the list
- Status code should be 201 Created

---

### 7. PUT `/api/creators/packs/:packId`

**Expected Response:**
```json
{
  "success": true,
  "pack": {
    "id": "uuid",
    "name": "Updated Name",
    "description": "Updated description",
    "updated_at": "2024-01-01T12:00:00Z"
  }
}
```

**Notes:**
- Frontend will update the pack in the list with new data

---

### 8. DELETE `/api/creators/packs/:packId`

**Expected Response:**
```json
{
  "success": true,
  "message": "Pack deleted successfully"
}
```

**Error Response (if pack has templates):**
```json
{
  "error": "Cannot delete pack with templates",
  "details": "Please delete all templates first"
}
```

**Status Code:** 400

---

### 9. GET `/api/creators/packs/:packId/templates`

**Expected Response:**
```json
{
  "templates": [
    {
      "id": "uuid",                   // Required
      "name": "Elegant Bride",        // Required (string)
      "category": "pack",             // Required: "pack" | "trending"
      "gender": "female",             // Required: "male" | "female" | "unisex"
      "sample_image_url": "https://...", // Required (string)
      "created_at": "2024-01-01T00:00:00Z" // Required (ISO string)
    }
  ]
}
```

**Notes:**
- Array can be empty `[]`
- `sample_image_url` must be a valid, accessible URL

---

### 10. POST `/api/creators/templates`

**Expected Response:**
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

**Notes:**
- `props` is a JSON object (not a string)
- `sample_image_url` must be accessible immediately
- Status code should be 201 Created

---

### 11. PUT `/api/creators/templates/:templateId`

**Expected Response:**
```json
{
  "success": true,
  "template": {
    "id": "uuid",
    "name": "Updated Name",
    "updated_at": "2024-01-01T12:00:00Z"
  }
}
```

**Notes:**
- Include all updated fields in response
- If image was updated, include new `sample_image_url`

---

### 12. DELETE `/api/creators/templates/:templateId`

**Expected Response:**
```json
{
  "success": true,
  "message": "Template deleted successfully"
}
```

---

## Admin Endpoints

### 1. GET `/api/admin/creators/pending`

**Expected Response:**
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
      "packs_count": 0  // Optional: number of packs created
    }
  ]
}
```

**Notes:**
- Array can be empty `[]` if no pending creators
- `packs_count` is optional but helpful for admin

---

### 2. POST `/api/admin/creators/:creatorId/approve`

**Expected Response:**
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

---

### 3. POST `/api/admin/creators/:creatorId/reject`

**Expected Response:**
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

---

## Error Response Format

All errors should follow this format:

```json
{
  "error": "Error message",
  "details": "Additional details or validation errors"
}
```

### Common Error Scenarios

**401 Unauthorized:**
```json
{
  "error": "Authentication required",
  "details": "Invalid or expired token"
}
```

**403 Forbidden:**
```json
{
  "error": "Not authorized",
  "details": "Creator account not approved"
}
```

**404 Not Found:**
```json
{
  "error": "Resource not found",
  "details": "Pack with ID {uuid} not found"
}
```

**400 Bad Request (Validation):**
```json
{
  "error": "Validation error",
  "details": {
    "occasion_id": "Occasion ID is required",
    "name": "Name must be at least 3 characters"
  }
}
```

**500 Internal Server Error:**
```json
{
  "error": "Failed to process request",
  "details": "Error message (only in development)"
}
```

---

## Important Notes

1. **All timestamps** must be ISO 8601 format: `"2024-01-01T00:00:00Z"`

2. **Arrays** should always be arrays, never `null`:
   - ✅ `"cities_served": []`
   - ❌ `"cities_served": null`

3. **Optional fields** can be `null` or empty strings:
   - ✅ `"bio": null`
   - ✅ `"bio": ""`
   - ❌ `"bio": undefined` (omit field if not present)

4. **Numbers** should be actual numbers, not strings:
   - ✅ `"price_naira": 3500`
   - ❌ `"price_naira": "3500"`

5. **Image URLs** must be:
   - Publicly accessible
   - HTTPS URLs
   - Valid image formats (jpg, png, webp)

6. **Success responses** can include `success: true` or just a `message` field - frontend handles both

7. **Status codes**:
   - 200: Success
   - 201: Created (for POST requests creating resources)
   - 400: Bad Request (validation errors)
   - 401: Unauthorized (authentication required)
   - 403: Forbidden (not authorized)
   - 404: Not Found
   - 500: Internal Server Error

---

## Quick Reference: What Frontend Needs

### Printer Dashboard
- List of jobs with images, prices, delivery info
- Statistics (total, pending, delivered, revenue)
- Settings (business info, cities, prices, sizes)

### Creator Dashboard
- Creator profile with approval status
- Statistics (packs, templates, status)
- List of occasions (for dropdown)
- List of packs with template counts
- List of templates in a pack
- Ability to create/edit/delete packs and templates
- Image upload for templates

### Admin Page
- List of pending creators
- Ability to approve/reject creators

---

**Last Updated**: 2024-01-01
**Version**: 1.0.0


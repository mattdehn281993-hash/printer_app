# Marketing Ad Template Upload - Field Requirements Summary

**Purpose:** This document lists all input fields and requirements for the Marketing Ad Template upload form to ensure consistency between admin app and portal app.

---

## 📋 Required Fields

### 1. **Template Name** (Text Input)
- **Type:** Text
- **Required:** ✅ Yes
- **Validation:** Must not be empty/whitespace
- **Description:** Display name for the template

### 2. **Ad Type** (Dropdown)
- **Type:** Select/Dropdown
- **Required:** ✅ Yes
- **Options:**
  - `ai_influencer`
  - `product_promo`
  - `unboxing_demo`
  - `poster_graphic`
  - `ugc_style`
  - `fashion_showcase`
- **Auto-sets:** Template Type and Generation Method based on selection (see logic below)

### 3. **Template Type** (Dropdown)
- **Type:** Select/Dropdown
- **Required:** ✅ Yes
- **Options:**
  - `prompt` (text-to-image)
  - `image_to_image`
  - `direct_video`
- **Auto-set Logic:**
  - `fashion_showcase` → `image_to_image`
  - `unboxing_demo` → `direct_video`
  - `product_promo`, `poster_graphic` → `prompt`
  - Others can be manually set

### 4. **Generation Method** (Dropdown)
- **Type:** Select/Dropdown
- **Required:** ✅ Yes
- **Options:**
  - `prompt` (text-to-image)
  - `image_to_image`
  - `direct_video`
- **Note:** Usually matches Template Type, but can be overridden

### 5. **Aspect Ratio** (Dropdown)
- **Type:** Select/Dropdown
- **Required:** ✅ Yes
- **Options:**
  - `1:1` (Square)
  - `9:16` (Vertical/Portrait)
  - `16:9` (Horizontal/Landscape)
  - `4:3` (Standard)
  - `3:4` (Portrait Standard)
- **Auto-set Logic:**
  - `fashion_showcase` → `9:16`
  - `unboxing_demo` → `16:9`
  - `product_promo`, `poster_graphic` → `1:1`

### 6. **Base Prompt Configuration** (JSON Form Editor)
- **Type:** Form-based JSON editor (not raw JSON input)
- **Required:** ✅ Yes
- **Format:** JSON string (stored as JSONB in database)
- **Structure:** Varies by Template Type:
  
  **For `prompt` type:**
  ```json
  {
    "environment": { "background": "", "setting": "", "ambient": "" },
    "lighting": { "type": "", "quality": "", "direction": "" },
    "mood": "",
    "layout": { "product_position": "", "text_placement": "", "composition": "" },
    "typography": { "heading_style": "", "subheading_style": "", "cta_style": "" },
    "color_scheme": { "primary": "", "secondary": "", "text_color": "", "background_color": "" },
    "styling": { "overall_style": "" }
  }
  ```
  
  **For `image_to_image` type:**
  ```json
  {
    "environment": { "background": "", "setting": "", "ambient": "" },
    "lighting": { "type": "", "quality": "", "direction": "" },
    "mood": "",
    "model_instructions": { "posture": "", "expression": "", "product_interaction": "", "action": "", "video_script": "" },
    "styling": { "clothing_notes": "", "overall_style": "" },
    "product_placement": ""
  }
  ```
  
  **For `direct_video` type:**
  ```json
  {
    "environment": { "background": "", "setting": "", "ambient": "" },
    "lighting": { "type": "", "quality": "" },
    "mood": "",
    "hands_position": "",
    "motion": ""
  }
  ```
- **Validation:** Must be valid JSON format
- **UI:** Use form-based editor (collapsible sections) that generates JSON, not raw JSON textarea

### 7. **Sample Image** (File Upload)
- **Type:** File input
- **Required:** ✅ Yes
- **Accept:** `image/*`
- **Storage:** Upload to Supabase Storage at `marketing-ad-templates/{timestamp}.{ext}`
- **Purpose:** Preview/thumbnail image for the template

---

## 🔄 Conditional Fields

### 8. **Model Image** (File Upload)
- **Type:** File input
- **Required:** ✅ Yes (only if `template_type === 'image_to_image'`)
- **Accept:** `image/*`
- **Storage:** Upload to Supabase Storage at `marketing-ad-templates/models/{timestamp}_model.{ext}`
- **Purpose:** Pre-generated model image for image-to-image generation
- **Show When:** Template Type is `image_to_image`

### 9. **Model Metadata** (Form Fields)
- **Type:** Multiple dropdowns
- **Required:** ❌ Optional (but recommended for filtering)
- **Show When:** Template Type is `image_to_image`
- **Fields:**
  - **Gender** (Dropdown):
    - `male`
    - `female`
    - `non-binary`
  - **Race/Ethnicity** (Dropdown):
    - `african`
    - `asian`
    - `caucasian`
    - `hispanic`
    - `middle_eastern`
    - `mixed`
  - **Body Type** (Dropdown):
    - `slim`
    - `athletic`
    - `average`
    - `curvy`
    - `plus_size`
  - **Age Range** (Dropdown):
    - `18-25`
    - `26-35`
    - `36-45`
    - `46-55`
    - `55+`
- **Storage:** Stored as JSON object in `model_metadata` column

---

## ⚙️ Optional Fields

### 10. **Description** (Text Input)
- **Type:** Text
- **Required:** ❌ No
- **Description:** Optional description of the template

### 11. **Category** (Text Input)
- **Type:** Text
- **Required:** ❌ No
- **Placeholder:** "e.g., luxury, casual, professional"
- **Description:** Optional category for organizing templates

### 12. **Product Images Settings** (Checkbox + Number Input)
- **Type:** Checkbox + Number input
- **Required:** ❌ No (has defaults)
- **Fields:**
  - **Requires Product Images** (Checkbox):
    - Default: `true`
    - Description: Whether users must upload product images
  - **Max Product Images** (Number Input):
    - Default: `3`
    - Min: `1`
    - Max: `5`
    - Show When: "Requires Product Images" is checked
    - Description: Maximum number of product images users can upload

---

## 💾 Database Schema Fields

When saving to `marketing_ad_templates` table, include:

```typescript
{
  name: string,                    // Required
  description: string | null,       // Optional
  business_type: string,           // Keep for backward compatibility (old field)
  ad_type: string,                // Required (new field)
  category: string | null,         // Optional
  base_prompt: string,            // Required (JSON string, stored as JSONB)
  sample_image_url: string,       // Required (from uploaded file)
  template_type: string,          // Required ('prompt' | 'image_to_image' | 'direct_video')
  generation_method: string,       // Required (usually matches template_type)
  aspect_ratio: string,           // Required
  requires_product_images: boolean, // Default: true
  max_product_images: number,      // Default: 3
  model_image_url: string | null,  // Required if template_type === 'image_to_image'
  model_metadata: object | null,   // Optional JSON object with gender, race, body_type, age_range
  is_active: boolean,              // Default: true
  created_at: timestamp,          // Auto-set
  updated_at: timestamp           // Auto-set
}
```

---

## 🔄 Auto-Set Logic

When **Ad Type** changes, automatically set:

| Ad Type | Template Type | Generation Method | Aspect Ratio |
|---------|--------------|-------------------|--------------|
| `fashion_showcase` | `image_to_image` | `image_to_image` | `9:16` |
| `unboxing_demo` | `direct_video` | `direct_video` | `16:9` |
| `product_promo` | `prompt` | `prompt` | `1:1` |
| `poster_graphic` | `prompt` | `prompt` | `1:1` |
| `ai_influencer` | (manual) | (manual) | (manual) |
| `ugc_style` | (manual) | (manual) | (manual) |

**Note:** User can override Template Type, Generation Method, and Aspect Ratio after auto-set.

---

## ✅ Validation Rules

1. **Template Name:** Must not be empty or whitespace only
2. **Base Prompt:** Must be valid JSON format
3. **Model Image:** Required if `template_type === 'image_to_image'`
4. **Sample Image:** Required (file must be uploaded)
5. **Max Product Images:** Must be between 1 and 5 (if product images required)

---

## 📤 File Upload Requirements

### Sample Image
- **Path:** `marketing-ad-templates/{timestamp}.{ext}`
- **Bucket:** `fotostudio-ai-images`
- **Max Size:** Recommended 10MB
- **Formats:** JPG, PNG, WebP, GIF

### Model Image (if applicable)
- **Path:** `marketing-ad-templates/models/{timestamp}_model.{ext}`
- **Bucket:** `fotostudio-ai-images`
- **Max Size:** Recommended 10MB
- **Formats:** JPG, PNG, WebP, GIF

---

## 🎯 Key Points for Implementation

1. **Base Prompt Editor:** Use a form-based editor (not raw JSON textarea) that generates JSON based on template type
2. **Conditional Fields:** Show Model Image and Model Metadata only when Template Type is `image_to_image`
3. **Auto-Set Logic:** Implement the auto-set logic when Ad Type changes
4. **Validation:** Validate JSON format before saving
5. **File Uploads:** Upload files to Supabase Storage and store URLs in database
6. **Backward Compatibility:** Keep `business_type` field for backward compatibility (can map old values to new `ad_type`)

---

## 📝 Example Form Flow

1. User selects **Ad Type** → Auto-sets Template Type, Generation Method, Aspect Ratio
2. User can override auto-set values if needed
3. If Template Type is `image_to_image`:
   - Show Model Image upload field (required)
   - Show Model Metadata fields (optional)
4. User fills Base Prompt Configuration using form editor
5. User uploads Sample Image (required)
6. User sets Product Images Settings (optional, has defaults)
7. User clicks Save → Validate → Upload files → Save to database

---

**Last Updated:** Based on AdminPage.tsx implementation (lines 1650-1957)


# Marketing Ad Section Revamp Instructions for Second App

**Purpose:** This document provides complete instructions for revamping the marketing ad section to follow the new simplified flow and ensure compatibility with the admin page.

---

## 🎯 Overview of Changes

### New Simplified Flow
For **AI Influencer**, **UGC Style**, and **Fashion Showcase** ad types:
- **User Upload Form:** Only requires product image(s) + a single customization prompt
- **Backend Processing:** Merges `model_image_url` (from template) + `base_prompt` (from template) + user's product image + user's customization prompt
- **Result:** Model holding/promoting the product with user's instructions

### Full Flow (Other Ad Types)
For **Product Promo**, **Poster Graphic**, **Unboxing Demo**:
- Keep the full form with all fields (heading, subheading, CTA, color scheme, style, etc.)

---

## 📋 Part 1: Admin Page Template Upload Form

**CRITICAL:** The second app MUST implement the exact same fields as the admin page to ensure templates are compatible.

### Required Fields (Must Match Admin Page Exactly)

#### 1. **Template Name** (Text Input)
- **Type:** Text input
- **Required:** ✅ Yes
- **Validation:** Must not be empty/whitespace
- **Placeholder:** "e.g., Elegant Perfume Ad, Fashion Model Pose"

#### 2. **Description** (Textarea)
- **Type:** Textarea (2 rows)
- **Required:** ❌ Optional
- **Placeholder:** "Brief description of this template..."

#### 3. **Ad Type** (Dropdown - Required)
- **Type:** Select/Dropdown
- **Required:** ✅ Yes
- **Options:**
  - `ai_influencer` - "AI Influencer"
  - `product_promo` - "Product Promo / Showcase"
  - `unboxing_demo` - "Unboxing / Demo Simulation"
  - `poster_graphic` - "Poster / Graphic Ad"
  - `ugc_style` - "UGC-Style Ad"
  - `fashion_showcase` - "Fashion Showcase"
- **Auto-Set Logic:** When Ad Type changes, automatically set Template Type, Generation Method, and Aspect Ratio (see table below)

#### 4. **Business Type** (Dropdown - Legacy/Optional)
- **Type:** Select/Dropdown
- **Required:** ❌ Optional (kept for backward compatibility)
- **Options:**
  - `influencers`
  - `fashion_models`
  - `perfume_ad`
  - `accessories`
- **Note:** This is a legacy field. Keep it for backward compatibility but prioritize `ad_type`.

#### 5. **Template Type** (Dropdown - Required)
- **Type:** Select/Dropdown
- **Required:** ✅ Yes
- **Options:**
  - `prompt` - "Prompt-based (text description)"
  - `image_to_image` - "Image-to-Image (uses model images)"
  - `direct_video` - "Direct Video (generates video directly)"
- **Auto-Set Logic:** See table below

#### 6. **Generation Method** (Dropdown - Required)
- **Type:** Select/Dropdown
- **Required:** ✅ Yes
- **Options:**
  - `prompt` - "Prompt (text-to-image)"
  - `image_to_image` - "Image-to-Image"
  - `direct_video` - "Direct Video"
- **Note:** Usually matches Template Type, but can be overridden

#### 7. **Aspect Ratio** (Dropdown - Required)
- **Type:** Select/Dropdown
- **Required:** ✅ Yes
- **Options:**
  - `1:1` - "1:1 (Square)"
  - `9:16` - "9:16 (Vertical/Portrait)"
  - `16:9` - "16:9 (Horizontal/Landscape)"
  - `4:3` - "4:3 (Standard)"
  - `3:4` - "3:4 (Portrait Standard)"
- **Auto-Set Logic:** See table below

#### 8. **Category** (Text Input - Optional)
- **Type:** Text input
- **Required:** ❌ Optional
- **Placeholder:** "e.g., luxury, casual, professional"

#### 9. **Base Prompt Configuration** (JSON Editor - Required)
- **Type:** JSON textarea (NOT form-based - simplified to direct JSON input)
- **Required:** ✅ Yes
- **Format:** JSON string (stored as JSONB in database)
- **Validation:** Must be valid JSON format
- **Structure:** Varies by Template Type (see examples below)
- **UI:** Single textarea with monospace font, JSON validation, and error display

**Base Prompt JSON Structure Examples:**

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

#### 10. **Sample Image** (File Upload - Required)
- **Type:** File input
- **Required:** ✅ Yes
- **Accept:** `image/*`
- **Storage:** Upload to Supabase Storage at `marketing-ad-templates/{timestamp}.{ext}`
- **Purpose:** Preview/thumbnail image for the template

### Conditional Fields (Show Only When Template Type = `image_to_image`)

#### 11. **Model Image** (File Upload - Required if `image_to_image`)
- **Type:** File input
- **Required:** ✅ Yes (only if `template_type === 'image_to_image'`)
- **Accept:** `image/*`
- **Storage:** Upload to Supabase Storage at `marketing-ad-templates/models/{timestamp}_model.{ext}`
- **Purpose:** Pre-generated model image for image-to-image generation
- **Show When:** Template Type is `image_to_image`
- **Validation:** Must be uploaded if Template Type is `image_to_image`

#### 12. **Model Metadata** (Form Fields - Optional)
- **Type:** Multiple dropdowns in a grid (2 columns)
- **Required:** ❌ Optional (but recommended for filtering)
- **Show When:** Template Type is `image_to_image`
- **Fields:**
  - **Gender** (Dropdown):
    - Options: `male`, `female`, `non-binary`
  - **Race/Ethnicity** (Dropdown):
    - Options: `african`, `asian`, `caucasian`, `hispanic`, `middle_eastern`, `mixed`
  - **Body Type** (Dropdown):
    - Options: `slim`, `athletic`, `average`, `curvy`, `plus_size`
  - **Age Range** (Dropdown):
    - Options: `18-25`, `26-35`, `36-45`, `46-55`, `55+`
- **Storage:** Stored as JSON object in `model_metadata` column

### Optional Settings

#### 13. **Product Images Settings** (Checkbox + Number Input)
- **Type:** Checkbox + Number input
- **Required:** ❌ No (has defaults)
- **Fields:**
  - **Requires Product Images** (Checkbox):
    - Default: `true`
    - Description: "Requires product images from user"
  - **Max Product Images** (Number Input):
    - Default: `3`
    - Min: `1`
    - Max: `5`
    - Show When: "Requires Product Images" is checked
    - Description: Maximum number of product images users can upload

---

## 🔄 Auto-Set Logic (CRITICAL - Must Implement)

When **Ad Type** changes, automatically set these fields:

| Ad Type | Template Type | Generation Method | Aspect Ratio |
|---------|--------------|-------------------|--------------|
| `ai_influencer` | `image_to_image` | `image_to_image` | `9:16` |
| `ugc_style` | `image_to_image` | `image_to_image` | `9:16` |
| `fashion_showcase` | `image_to_image` | `image_to_image` | `9:16` |
| `unboxing_demo` | `direct_video` | `direct_video` | `16:9` |
| `product_promo` | `prompt` | `prompt` | `1:1` |
| `poster_graphic` | `prompt` | `prompt` | `1:1` |

**Note:** User can override Template Type, Generation Method, and Aspect Ratio after auto-set.

---

## 📋 Part 2: User Upload Form (Simplified Flow)

### For AI Influencer, UGC Style, and Fashion Showcase

**CRITICAL CHANGE:** These ad types now use a simplified form with only:
1. **Product Image Upload** (1-2 images based on template settings)
2. **Customization Prompt** (single textarea)

**Remove these fields for simplified flow:**
- ❌ Heading
- ❌ Subheading
- ❌ Call to Action (CTA)
- ❌ Color Scheme Selection
- ❌ Style Selection
- ❌ Background Selection
- ❌ Variation Count
- ❌ Additional Instructions (replaced by customization prompt)

**Keep these fields:**
- ✅ Product Image Upload
- ✅ Customization Prompt (replaces all text/instruction fields)

### Customization Prompt Field

**Label:** 
- AI Influencer: "How should the model promote your product?"
- UGC Style: "How should the creator showcase your product?"
- Fashion Showcase: "How should the model present your outfit?"

**Placeholder Examples:**
- AI Influencer: "e.g., Model holding product with a smile, pointing at key features, in a lifestyle setting"
- UGC Style: "e.g., Creator unboxing product, showing it in use, authentic review style"
- Fashion Showcase: "e.g., Model posing elegantly, showcasing the outfit from different angles"

**Help Text:**
- AI Influencer: "💡 Describe how the influencer should promote your product. The model's appearance and base styling come from the template."
- UGC Style: "💡 Describe how the creator should showcase your product. The base styling comes from the template."
- Fashion Showcase: "💡 Describe how the model should present your outfit. The model's appearance and base styling come from the template."

### For Other Ad Types (Product Promo, Poster Graphic, Unboxing Demo)

**Keep the full form with all fields:**
- ✅ Product Image Upload
- ✅ Heading
- ✅ Subheading
- ✅ Call to Action (CTA)
- ✅ Color Scheme Selection
- ✅ Style Selection (for applicable types)
- ✅ Background Selection (for applicable types)
- ✅ Variation Count (for Product Promo)
- ✅ Additional Instructions

---

## 🔌 Backend Integration Requirements

### Request Body Format

When user submits the upload form, send to `/api/marketing-ads/generate`:

```typescript
{
  userId: string,
  templateId: string,
  imageUrl: string | string[], // Product image(s) URL(s) from Cloudinary
  businessType: string, // Keep for backward compatibility
  ad_type: string, // 'ai_influencer' | 'product_promo' | etc.
  variationCount?: number, // For Product Promo (1-3)
  userPrompt: {
    heading?: string, // For full flow ad types
    subheading?: string, // For full flow ad types
    cta?: string, // For full flow ad types
    additionalInstructions?: string, // For full flow ad types
    customizationPrompt: string // For simplified flow (AI Influencer, UGC, Fashion)
  },
  // Optional fields for Fashion Showcase
  fashionModelParams?: {
    gender?: string,
    race?: string,
    bodyType?: string,
    ageRange?: string
  },
  background?: string // For Fashion Showcase
}
```

### Backend Processing Flow

For **AI Influencer**, **UGC Style**, and **Fashion Showcase**:

1. **Fetch Template:**
   - Get `model_image_url` (for AI Influencer/Fashion)
   - Get `base_prompt` (JSON with model pose, behavior, background instructions)
   - Get `template_type` and `generation_method`

2. **Merge Data:**
   - `model_image_url` + `base_prompt` + user's `product_image` + user's `customizationPrompt`
   - The `base_prompt` contains instructions on how model should pose, behave, and background
   - The `customizationPrompt` contains user's instructions on how model should promote/showcase the product

3. **Generate:**
   - Send to Replicate with merged prompt
   - Result: Model holding/promoting the product with user's customization

**Example Merged Prompt Structure:**
```
[Base Prompt from Template - JSON parsed to text]
- Environment: {background, setting, ambient}
- Lighting: {type, quality, direction}
- Model Instructions: {posture, expression, product_interaction, action}
- Styling: {clothing_notes, overall_style}

[User Customization Prompt]
- How model should promote product: {user's customizationPrompt}

[Product Image]
- User's product image URL

[Model Image - for AI Influencer/Fashion]
- Template's model_image_url
```

---

## 💾 Database Schema

When saving template to `marketing_ad_templates` table:

```typescript
{
  name: string,                    // Required
  description: string | null,       // Optional
  business_type: string,           // Keep for backward compatibility
  ad_type: string,                // Required
  category: string | null,         // Optional
  base_prompt: string,            // Required (JSON string, stored as JSONB)
  sample_image_url: string,       // Required
  template_type: string,          // Required
  generation_method: string,       // Required
  aspect_ratio: string,           // Required
  requires_product_images: boolean, // Default: true
  max_product_images: number,      // Default: 3
  model_image_url: string | null,  // Required if template_type === 'image_to_image'
  model_metadata: object | null,   // Optional JSON object
  is_active: boolean,              // Default: true
  created_at: timestamp,          // Auto-set
  updated_at: timestamp           // Auto-set
}
```

---

## ✅ Validation Rules

### Template Upload Form:
1. **Template Name:** Must not be empty or whitespace only
2. **Base Prompt:** Must be valid JSON format
3. **Model Image:** Required if `template_type === 'image_to_image'`
4. **Sample Image:** Required (file must be uploaded)
5. **Max Product Images:** Must be between 1 and 5 (if product images required)

### User Upload Form:
1. **Product Images:** Must upload at least `min` images (from template settings)
2. **Customization Prompt:** Optional but recommended for simplified flow
3. **All Fields:** Required for full flow ad types (Product Promo, Poster Graphic)

---

## 🎨 UI/UX Guidelines

### Admin Page Template Form:
- Use consistent styling with dark theme (`#191022` background, `#590da5` accents)
- Show conditional fields (Model Image, Model Metadata) only when Template Type is `image_to_image`
- Display JSON validation errors clearly
- Show file previews for uploaded images
- Auto-set fields should be visually indicated (e.g., "Auto-set based on Ad Type")

### User Upload Form:
- **Simplified Flow:** Clean, minimal interface with just image upload + prompt
- **Full Flow:** All fields visible, organized in sections
- Use clear labels and helpful placeholders
- Show validation errors inline
- Disable Generate button until all required fields are filled

---

## 📝 Implementation Checklist

### Admin Page Template Upload:
- [ ] Implement all required fields (Template Name, Ad Type, Template Type, etc.)
- [ ] Implement auto-set logic when Ad Type changes
- [ ] Implement conditional fields (Model Image, Model Metadata) for `image_to_image`
- [ ] Implement JSON textarea for Base Prompt with validation
- [ ] Implement file uploads for Sample Image and Model Image
- [ ] Implement Product Images Settings (checkbox + number input)
- [ ] Validate all fields before saving
- [ ] Upload files to Supabase Storage
- [ ] Save to `marketing_ad_templates` table with correct schema

### User Upload Form:
- [ ] Detect ad type and show simplified flow for AI Influencer, UGC Style, Fashion Showcase
- [ ] Show full form for Product Promo, Poster Graphic, Unboxing Demo
- [ ] Implement product image upload (1-N images based on template)
- [ ] Implement customization prompt textarea for simplified flow
- [ ] Implement all fields for full flow
- [ ] Send correct request body format to backend
- [ ] Handle response and display generated ad

### Backend Integration:
- [ ] Ensure `/api/marketing-ads/generate` accepts `customizationPrompt` in `userPrompt`
- [ ] Ensure backend fetches `model_image_url` from template for AI Influencer/Fashion
- [ ] Ensure backend merges `base_prompt` + `customizationPrompt` + product image
- [ ] Ensure backend sends correct data to Replicate

---

## 🔗 Reference Files

- **Admin Page Implementation:** `src/components/AdminPage.tsx` (lines 1607-1957)
- **User Upload Form:** `src/components/MarketingAdUpload.tsx`
- **Base Prompt Editor:** `src/components/BasePromptFormEditor.tsx`
- **Field Summary:** `MARKETING_AD_TEMPLATE_FIELDS_SUMMARY.md`

---

## 📞 Questions or Issues?

If you encounter any issues or need clarification:
1. Check the reference files listed above
2. Verify field names match exactly (case-sensitive)
3. Ensure JSON structure matches the examples provided
4. Test with existing templates from the admin app

---

**Last Updated:** Based on latest implementation (simplified flow for AI Influencer/UGC/Fashion)


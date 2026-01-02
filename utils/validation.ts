/**
 * Input validation utilities
 * SECURITY: Comprehensive validation for all user inputs
 */

// File upload limits
export const FILE_CONSTRAINTS = {
  MAX_IMAGE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  ALLOWED_IMAGE_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.webp'],
};

// Text input limits
export const TEXT_LIMITS = {
  NAME_MAX: 100,
  BUSINESS_NAME_MAX: 200,
  DESCRIPTION_MAX: 1000,
  BIO_MAX: 500,
  WEBSITE_MAX: 200,
  PHONE_MAX: 20,
  CITY_MAX: 100,
  CITIES_MAX_COUNT: 50, // Maximum number of cities in array
  PROMPT_MAX: 5000,
  PROPS_JSON_MAX: 10000,
};

/**
 * Validate image file
 */
export const validateImageFile = (file: File | null): { valid: boolean; error?: string } => {
  if (!file) {
    return { valid: false, error: 'Image file is required' };
  }

  // Check file size
  if (file.size > FILE_CONSTRAINTS.MAX_IMAGE_SIZE) {
    return {
      valid: false,
      error: `Image size must be less than ${FILE_CONSTRAINTS.MAX_IMAGE_SIZE / (1024 * 1024)}MB. Current size: ${(file.size / (1024 * 1024)).toFixed(2)}MB`,
    };
  }

  // Check MIME type
  if (!FILE_CONSTRAINTS.ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `Invalid image type. Allowed types: ${FILE_CONSTRAINTS.ALLOWED_IMAGE_TYPES.join(', ')}`,
    };
  }

  // Check file extension
  const extension = '.' + file.name.split('.').pop()?.toLowerCase();
  if (!FILE_CONSTRAINTS.ALLOWED_IMAGE_EXTENSIONS.includes(extension)) {
    return {
      valid: false,
      error: `Invalid file extension. Allowed: ${FILE_CONSTRAINTS.ALLOWED_IMAGE_EXTENSIONS.join(', ')}`,
    };
  }

  return { valid: true };
};

/**
 * Validate text length
 */
export const validateTextLength = (
  text: string,
  fieldName: string,
  maxLength: number,
  minLength: number = 1
): { valid: boolean; error?: string } => {
  const trimmed = text.trim();
  
  if (trimmed.length < minLength) {
    return { valid: false, error: `${fieldName} must be at least ${minLength} character(s)` };
  }
  
  if (trimmed.length > maxLength) {
    return {
      valid: false,
      error: `${fieldName} must be less than ${maxLength} characters (currently ${trimmed.length})`,
    };
  }
  
  return { valid: true };
};

/**
 * Validate email format
 */
export const validateEmail = (email: string): { valid: boolean; error?: string } => {
  if (!email.trim()) {
    return { valid: false, error: 'Email is required' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: 'Invalid email format' };
  }

  if (email.length > 254) { // RFC 5321 limit
    return { valid: false, error: 'Email address is too long' };
  }

  return { valid: true };
};

/**
 * Validate URL format
 */
export const validateUrl = (url: string): { valid: boolean; error?: string } => {
  if (!url.trim()) {
    return { valid: true }; // URL is optional
  }

  try {
    const urlObj = new URL(url);
    
    // Only allow http and https
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return { valid: false, error: 'URL must start with http:// or https://' };
    }

    if (url.length > TEXT_LIMITS.WEBSITE_MAX) {
      return { valid: false, error: `URL must be less than ${TEXT_LIMITS.WEBSITE_MAX} characters` };
    }

    return { valid: true };
  } catch {
    return { valid: false, error: 'Invalid URL format' };
  }
};

/**
 * Validate phone number (basic validation)
 */
export const validatePhone = (phone: string): { valid: boolean; error?: string } => {
  if (!phone.trim()) {
    return { valid: true }; // Phone is optional
  }

  // Remove common phone number characters for validation
  const cleaned = phone.replace(/[\s\-\(\)\+]/g, '');
  
  // Check if it's all digits (with optional + at start)
  if (!/^\+?\d{7,15}$/.test(cleaned)) {
    return { valid: false, error: 'Invalid phone number format. Use format: +1234567890' };
  }

  if (phone.length > TEXT_LIMITS.PHONE_MAX) {
    return { valid: false, error: `Phone number must be less than ${TEXT_LIMITS.PHONE_MAX} characters` };
  }

  return { valid: true };
};

/**
 * Validate cities array (comma-separated string)
 */
export const validateCities = (cities: string): { valid: boolean; error?: string; citiesArray?: string[] } => {
  if (!cities.trim()) {
    return { valid: false, error: 'At least one city is required' };
  }

  // Convert to array
  const citiesArray = cities
    .split(',')
    .map(city => city.trim())
    .filter(city => city.length > 0);

  if (citiesArray.length === 0) {
    return { valid: false, error: 'At least one city is required' };
  }

  // Check max count
  if (citiesArray.length > TEXT_LIMITS.CITIES_MAX_COUNT) {
    return {
      valid: false,
      error: `Maximum ${TEXT_LIMITS.CITIES_MAX_COUNT} cities allowed (you provided ${citiesArray.length})`,
    };
  }

  // Validate each city name
  for (const city of citiesArray) {
    if (city.length > TEXT_LIMITS.CITY_MAX) {
      return {
        valid: false,
        error: `City name "${city}" is too long (max ${TEXT_LIMITS.CITY_MAX} characters)`,
      };
    }

    // Check for potentially malicious content (basic)
    if (/<script|javascript:|onerror=/i.test(city)) {
      return { valid: false, error: 'Invalid characters in city name' };
    }
  }

  return { valid: true, citiesArray };
};

/**
 * Validate JSON string
 */
export const validateJson = (jsonString: string, fieldName: string = 'JSON'): { valid: boolean; error?: string; parsed?: any } => {
  if (!jsonString.trim()) {
    return { valid: true }; // JSON is optional
  }

  try {
    const parsed = JSON.parse(jsonString);

    // Check size
    if (jsonString.length > TEXT_LIMITS.PROPS_JSON_MAX) {
      return {
        valid: false,
        error: `${fieldName} is too large (max ${TEXT_LIMITS.PROPS_JSON_MAX} characters)`,
      };
    }

    return { valid: true, parsed };
  } catch (error) {
    return { valid: false, error: `Invalid ${fieldName} format: ${error instanceof Error ? error.message : 'Parse error'}` };
  }
};

/**
 * Sanitize HTML in text (basic - remove script tags)
 */
export const sanitizeText = (text: string): string => {
  // Remove script tags and their content
  return text
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/onerror=/gi, '');
};

/**
 * Validate name field
 */
export const validateName = (name: string, fieldName: string = 'Name'): { valid: boolean; error?: string } => {
  const sanitized = sanitizeText(name);
  
  return validateTextLength(sanitized, fieldName, TEXT_LIMITS.NAME_MAX, 1);
};

/**
 * Validate business name
 */
export const validateBusinessName = (name: string): { valid: boolean; error?: string } => {
  const sanitized = sanitizeText(name);
  
  return validateTextLength(sanitized, 'Business name', TEXT_LIMITS.BUSINESS_NAME_MAX, 1);
};

/**
 * Validate description/bio field
 */
export const validateDescription = (description: string, fieldName: string = 'Description'): { valid: boolean; error?: string } => {
  if (!description.trim()) {
    return { valid: true }; // Description is optional
  }

  const sanitized = sanitizeText(description);
  
  return validateTextLength(sanitized, fieldName, TEXT_LIMITS.DESCRIPTION_MAX, 0);
};

/**
 * Validate prompt field
 */
export const validatePrompt = (prompt: string): { valid: boolean; error?: string } => {
  const sanitized = sanitizeText(prompt);
  
  return validateTextLength(sanitized, 'Prompt', TEXT_LIMITS.PROMPT_MAX, 1);
};


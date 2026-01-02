/**
 * API Client
 * Handles all HTTP requests to Supabase Edge Functions
 */
import { SUPABASE_URL } from './config';
import { getAuthToken, removeAuthToken } from './auth';

export interface ApiError {
  error: string;
  details?: string | Record<string, any>;
}

class ApiClient {
  private baseURL: string;

  constructor() {
    // Use Supabase Edge Functions base URL
    this.baseURL = SUPABASE_URL ? `${SUPABASE_URL}/functions/v1` : '';
    if (!this.baseURL) {
      console.error('SUPABASE_URL is not configured. Please set VITE_SUPABASE_URL in .env');
    }
  }

  /**
   * Get authorization header
   * SECURITY: Gets token from Supabase session instead of localStorage
   */
  private async getAuthHeaders(): Promise<HeadersInit> {
    const token = await getAuthToken();
    const headers: HeadersInit = {};
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  }

  /**
   * Handle API response
   */
  private async handleResponse<T>(response: Response): Promise<T> {
    // Handle 401 Unauthorized - clear auth and redirect
    if (response.status === 401) {
      await removeAuthToken();
      // Redirect to login will be handled by App.tsx
      throw new Error('Authentication required. Please log in again.');
    }

    // Handle 403 Forbidden
    if (response.status === 403) {
      const error = await response.json().catch(() => ({ error: 'Access forbidden' }));
      throw new Error(error.error || 'You do not have permission to perform this action.');
    }

    // Handle 404 Not Found
    if (response.status === 404) {
      const error = await response.json().catch(() => ({ error: 'Resource not found' }));
      throw new Error(error.error || 'The requested resource was not found.');
    }

    // Parse JSON response
    const data = await response.json();

    // Handle error responses
    if (!response.ok) {
      const error: ApiError = {
        error: data.error || `Request failed with status ${response.status}`,
        details: data.details,
      };
      throw new Error(error.error);
    }

    return data;
  }

  /**
   * GET request
   */
  async get<T>(endpoint: string): Promise<T> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'GET',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
    });

    return this.handleResponse<T>(response);
  }

  /**
   * POST request (JSON)
   */
  async post<T>(endpoint: string, body?: any): Promise<T> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    return this.handleResponse<T>(response);
  }

  /**
   * PUT request (JSON)
   */
  async put<T>(endpoint: string, body?: any): Promise<T> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'PUT',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    return this.handleResponse<T>(response);
  }

  /**
   * DELETE request
   */
  async delete<T>(endpoint: string): Promise<T> {
    const headers = await this.getAuthHeaders();
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'DELETE',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
    });

    return this.handleResponse<T>(response);
  }

  /**
   * POST request with FormData (for file uploads)
   */
  async postFormData<T>(endpoint: string, formData: FormData): Promise<T> {
    const token = await getAuthToken();
    const headers: HeadersInit = {};
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    // Don't set Content-Type - browser will set it with boundary

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'POST',
      headers,
      body: formData,
    });

    return this.handleResponse<T>(response);
  }

  /**
   * PUT request with FormData (for file uploads)
   */
  async putFormData<T>(endpoint: string, formData: FormData): Promise<T> {
    const token = await getAuthToken();
    const headers: HeadersInit = {};
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    // Don't set Content-Type - browser will set it with boundary

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'PUT',
      headers,
      body: formData,
    });

    return this.handleResponse<T>(response);
  }
}

// Export singleton instance
export const apiClient = new ApiClient();


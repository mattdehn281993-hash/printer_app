/**
 * Main App Status Update Utility
 * Handles syncing order status updates to the main FotoStudio AI app
 */

export type OrderStatus = 'accepted' | 'printed' | 'shipped' | 'delivered' | 'cancelled'

export interface StatusUpdateRequest {
  status: OrderStatus
  printerId?: string
  notes?: string
}

export interface StatusUpdateResponse {
  success: boolean
  message?: string
  error?: string
}

export interface StatusUpdateError extends Error {
  code?: string
  retryable?: boolean
}

/**
 * Update order status in main app
 * @param jobId - The job ID (e.g., "WA-1234567890-ABC123")
 * @param status - The new status
 * @param printerId - Optional printer ID (required for 'accepted' status)
 * @param notes - Optional notes for the status update
 * @returns Promise that resolves to success response or throws error
 */
export async function updateMainAppStatus(
  jobId: string,
  status: OrderStatus,
  printerId?: string,
  notes?: string
): Promise<StatusUpdateResponse> {
  const mainAppUrl = Deno.env.get('MAIN_APP_URL')
  const mainAppApiKey = Deno.env.get('MAIN_APP_API_KEY')

  // Validate configuration
  if (!mainAppUrl) {
    const error: StatusUpdateError = new Error('MAIN_APP_URL is not configured')
    error.code = 'CONFIG_ERROR'
    error.retryable = false
    throw error
  }

  // Build request URL
  const url = `${mainAppUrl}/api/print-job/${jobId}/status`

  // Prepare request body
  const body: StatusUpdateRequest = {
    status,
    notes,
  }

  // Add printerId if provided (required for 'accepted' status)
  if (printerId) {
    body.printerId = printerId
  } else if (status === 'accepted') {
    const error: StatusUpdateError = new Error('printerId is required for accepted status')
    error.code = 'MISSING_PRINTER_ID'
    error.retryable = false
    throw error
  }

  // Prepare headers
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  }

  // Add API key if configured
  if (mainAppApiKey) {
    headers['Authorization'] = `Bearer ${mainAppApiKey}`
  }

  try {
    // Make request to main app
    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body),
    })

    // Parse response
    const data = await response.json()

    // Handle error responses
    if (!response.ok) {
      const error: StatusUpdateError = new Error(
        data.error || data.message || `Status update failed with status ${response.status}`
      )
      error.code = data.code || `HTTP_${response.status}`
      
      // Determine if error is retryable
      // 4xx errors (except 401, 403) are usually not retryable
      // 5xx errors and network errors are retryable
      error.retryable = response.status >= 500 || response.status === 408 || response.status === 429

      throw error
    }

    // Return success response
    return {
      success: true,
      message: data.message || 'Status updated successfully',
    }
  } catch (error: any) {
    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      const networkError: StatusUpdateError = new Error('Network error: Failed to connect to main app')
      networkError.code = 'NETWORK_ERROR'
      networkError.retryable = true
      throw networkError
    }

    // Re-throw if it's already a StatusUpdateError
    if (error.code) {
      throw error
    }

    // Wrap unknown errors
    const unknownError: StatusUpdateError = new Error(error.message || 'Unknown error occurred')
    unknownError.code = 'UNKNOWN_ERROR'
    unknownError.retryable = true
    throw unknownError
  }
}

/**
 * Check if an error is retryable
 */
export function isRetryableError(error: StatusUpdateError): boolean {
  return error.retryable === true
}

/**
 * Get retry delay in milliseconds based on attempt number (exponential backoff)
 * @param attemptNumber - The attempt number (1-based)
 * @param baseDelayMs - Base delay in milliseconds (default: 1000)
 * @param maxDelayMs - Maximum delay in milliseconds (default: 60000)
 * @returns Delay in milliseconds
 */
export function getRetryDelay(attemptNumber: number, baseDelayMs: number = 1000, maxDelayMs: number = 60000): number {
  const delay = Math.min(baseDelayMs * Math.pow(2, attemptNumber - 1), maxDelayMs)
  // Add jitter to prevent thundering herd
  const jitter = Math.random() * 0.3 * delay
  return Math.floor(delay + jitter)
}


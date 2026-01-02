// CORS headers for Edge Functions
// SECURITY: Use specific origins instead of wildcard (*) in production

// Allowed origins - UPDATE THESE WITH YOUR PRODUCTION DOMAINS
const getAllowedOrigins = (): string[] => {
  const allowedOrigins = [
    // Add your production domains here
    // 'https://portal.fotostudio-ai.com',
    // 'https://www.fotostudio-ai.com',
  ];
  
  // Add development origins in development mode
  if (Deno.env.get('ENVIRONMENT') === 'development' || !Deno.env.get('ENVIRONMENT')) {
    allowedOrigins.push(
      'http://localhost:5173', // Portal app (primary dev port)
      'http://localhost:3000',  // Main app or alternative port
      'http://localhost:5174',  // Alternative port if 5173 is busy
      'http://127.0.0.1:5173',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:5174'
    );
  }
  
  return allowedOrigins;
};

// Get CORS headers with origin validation
export const getCorsHeaders = (origin: string | null): Record<string, string> => {
  const allowedOrigins = getAllowedOrigins();
  const requestOrigin = origin || '';
  
  // Validate origin - if it's in allowed list, use it; otherwise use first allowed origin (or reject)
  const corsOrigin = allowedOrigins.includes(requestOrigin) 
    ? requestOrigin 
    : (allowedOrigins.length > 0 ? allowedOrigins[0] : '*'); // Fallback to wildcard if no origins configured
  
  return {
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };
};

// Legacy corsHeaders for backward compatibility (will use first allowed origin or wildcard)
export const corsHeaders = getCorsHeaders(null);

// Helper function to create CORS response with origin validation
export const corsResponse = (body: any, status: number = 200, origin: string | null = null) => {
  const headers = getCorsHeaders(origin);
  
  return new Response(
    typeof body === 'string' ? body : JSON.stringify(body),
    {
      status,
      headers: {
        ...headers,
        'Content-Type': typeof body === 'string' ? 'text/plain' : 'application/json',
      },
    }
  );
}


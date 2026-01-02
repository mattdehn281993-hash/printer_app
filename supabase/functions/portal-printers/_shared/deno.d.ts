// Type declarations for Supabase Edge Functions (Deno runtime)

declare namespace Deno {
  export function serve(handler: (req: Request) => Response | Promise<Response>): void
  export namespace env {
    export function get(key: string): string | undefined
  }
}

// Type declarations for ESM imports
declare module 'https://esm.sh/@supabase/supabase-js@2.39.3' {
  import type { SupabaseClient, SupabaseClientOptions } from '@supabase/supabase-js'
  export function createClient(
    supabaseUrl: string,
    supabaseKey: string,
    options?: SupabaseClientOptions
  ): SupabaseClient<any>
  export * from '@supabase/supabase-js'
}


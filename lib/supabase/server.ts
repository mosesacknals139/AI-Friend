import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("CRITICAL: Missing Supabase environment variables in createServerSupabaseClient");
    // Return a safe mock client to prevent crash
    return {
      auth: {
        getUser: async () => ({ data: { user: null }, error: new Error("Missing credentials") }),
        getSession: async () => ({ data: { session: null }, error: new Error("Missing credentials") }),
        signOut: async () => ({ error: null }),
      },
      from: () => ({
        select: () => ({
          single: async () => ({ data: null, error: new Error("Missing credentials") }),
          maybeSingle: async () => ({ data: null, error: new Error("Missing credentials") }),
          order: () => ({ limit: () => ({ data: [] }) }),
          insert: async () => ({ data: null, error: null }),
        }),
        insert: async () => ({ error: null }),
      }),
    } as any;
  }

  return createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: Record<string, unknown>) {
          try {
            cookieStore.set({ name, value, ...options });
          } catch (error) {
            // Check if we are in a context where cookies cannot be set (e.g. rendering a page)
            // Silence the error to prevent crash, as it's often automatic session refresh logic
          }
        },
        remove(name: string, options: Record<string, unknown>) {
          try {
            cookieStore.set({ name, value: "", ...options, maxAge: 0 });
          } catch (error) {
            // Silence error
          }
        },
      },
    }
  );
}

export async function createServiceSupabaseClient() {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

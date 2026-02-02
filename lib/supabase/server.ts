import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

function getSafeMockClient() {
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

export async function createServerSupabaseClient() {
  try {
    const cookieStore = await cookies();

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("CRITICAL: Missing Supabase environment variables in createServerSupabaseClient");
      return getSafeMockClient();
    }

    const client = createServerClient(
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
            } catch {
              // Silence - cannot set cookies in some rendering contexts
            }
          },
          remove(name: string, options: Record<string, unknown>) {
            try {
              cookieStore.set({ name, value: "", ...options, maxAge: 0 });
            } catch {
              // Silence error
            }
          },
        },
      }
    );

    // Wrap auth.getUser to never throw - prevents "Cannot destructure property 'user' of undefined"
    const origGetUser = client.auth.getUser.bind(client.auth);
    client.auth.getUser = async () => {
      try {
        const result = await origGetUser();
        return { data: { user: result?.data?.user ?? null }, error: result?.error ?? null } as Awaited<ReturnType<typeof origGetUser>>;
      } catch (err) {
        console.error("[Supabase] auth.getUser failed:", err);
        return { data: { user: null }, error: err instanceof Error ? err : new Error(String(err)) } as Awaited<ReturnType<typeof origGetUser>>;
      }
    };
    return client;
  } catch (err) {
    console.error("[createServerSupabaseClient] Error:", err);
    return getSafeMockClient();
  }
}

export async function createServiceSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    const err = new Error("Missing SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL");
    console.error("[createServiceSupabaseClient]", err.message);
    throw err;
  }
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(url, key, { auth: { persistSession: false } });
}

// Both values are public by design: row-level security protects the data.
// Never put the secret (service role) key in a NEXT_PUBLIC_ variable.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function requireSupabaseEnv() {
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      "Supabase isn't configured. Copy .env.example to .env.local and fill it in.",
    );
  }
  return { url: supabaseUrl, key: supabasePublishableKey };
}

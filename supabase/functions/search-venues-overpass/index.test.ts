import "https://deno.land/std@0.224.0/dotenv/load.ts";
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const SUPABASE_URL = Deno.env.get("VITE_SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("VITE_SUPABASE_PUBLISHABLE_KEY")!;

// The venue search costs money and writes to the shared catalogue, so the
// public key alone (no signed-in user) must be rejected.
Deno.test("search-venues-overpass rejects callers who are not signed in", async () => {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/search-venues-overpass`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
      "apikey": SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ latitude: 53.5511, longitude: 9.9937, cuisines: ["Italian"], radius: 3000, limit: 10 }),
  });
  await response.text();
  assertEquals(response.status, 401);
});

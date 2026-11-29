// Shared by the places that use the optional AI features (dictation sentences,
// meanings): is the AI switched on in this build, and the signed-in person's
// token to send with a request (see functions/api/dictation.js for setup).
import { accountsConfigured, getSupabase } from "@/lib/supabaseClient";

export const aiConfigured = () => process.env.REACT_APP_DICTATION_AI === "true";

export async function getAccessToken() {
  try {
    const client = accountsConfigured() ? getSupabase() : null;
    const session = client ? await client.auth.getSession() : null;
    return session?.data?.session?.access_token || null;
  } catch (err) {
    return null;
  }
}

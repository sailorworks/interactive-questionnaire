// in supabase/functions/get-deepgram-token/index.ts

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const deepgramApiKey = Deno.env.get("DEEPGRAM_API_KEY");
    if (!deepgramApiKey) {
      throw new Error("Deepgram API Key is not set in secrets.");
    }

    // ******************************************************
    // ******************* FIX: CORRECT URL *****************
    // ******************************************************
    const response = await fetch("https://api.deepgram.com/v1/auth/grant", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${deepgramApiKey}`,
      },
      // ******************************************************
      // *********** FIX: CORRECT REQUEST BODY ****************
      // ******************************************************
      // This endpoint uses 'ttl_seconds' and grants 'usage:write' by default.
      body: JSON.stringify({
        ttl_seconds: 600, // 10 minutes
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Deepgram API error: ${response.status} - ${errorBody}`);
    }

    // ******************************************************
    // *********** FIX: CORRECT RESPONSE HANDLING ***********
    // ******************************************************
    // The response data is already in the format { "access_token": "...", "expires_in": ... }
    const data = await response.json();

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Error creating Deepgram token:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});

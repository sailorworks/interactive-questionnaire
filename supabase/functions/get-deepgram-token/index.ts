import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// Define CORS headers for security
const corsHeaders = {
  "Access-Control-Allow-Origin": "*", // Or your specific domain for production
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey",
};

serve(async (req) => {
  // This is a preflight request. We need to handle it.
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const deepgramApiKey = Deno.env.get("DEEPGRAM_API_KEY");
    if (!deepgramApiKey) {
      throw new Error("Deepgram API Key is not set in secrets.");
    }

    const response = await fetch("https://api.deepgram.com/v1/keys", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${deepgramApiKey}`,
      },
      body: JSON.stringify({
        comment: `Temporary key for session ${Date.now()}`,
        scopes: ["usage:write"], // This scope is needed for live transcription
        timeToLiveInSeconds: 600, // Token will be valid for 10 minutes
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Deepgram API error: ${response.status} - ${errorBody}`);
    }

    const data = await response.json();

    // The Deepgram SDK needs the key to be named 'access_token'
    const result = { access_token: data.key };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});

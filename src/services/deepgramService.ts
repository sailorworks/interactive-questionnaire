import { supabase } from "./supabaseClient";

export class DeepgramService {
  private static token: string | null = null;
  private static tokenTimestamp: number = 0;
  private static tokenExpiryMs: number = 590 * 1000; // 9.8 minutes
  private static isTokenFetching: boolean = false;
  private static tokenPromise: Promise<string> | null = null;

  static async getToken(forceRefresh = false): Promise<string> {
    const now = Date.now();
    if (
      !forceRefresh &&
      this.token &&
      now - this.tokenTimestamp < this.tokenExpiryMs
    ) {
      return this.token;
    }

    if (this.isTokenFetching && this.tokenPromise) {
      return this.tokenPromise;
    }

    console.log("🔑 Fetching new Deepgram token...");
    this.isTokenFetching = true;

    this.tokenPromise = new Promise(async (resolve, reject) => {
      try {
        const { data, error } = await supabase.functions.invoke(
          "get-deepgram-token"
        );
        if (error) throw error;

        const { access_token } = data;
        if (!access_token) throw new Error("No access token from function.");

        this.token = access_token;
        this.tokenTimestamp = Date.now();
        console.log("✅ Deepgram token fetched successfully.");
        resolve(access_token);
      } catch (err) {
        console.error("❌ Failed to fetch Deepgram token:", err);
        reject(err);
      } finally {
        this.isTokenFetching = false;
      }
    });

    return this.tokenPromise;
  }
}

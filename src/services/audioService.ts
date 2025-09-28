import { supabase } from "./supabaseClient"; // IMPORTANT: Import the supabase client

export class AudioService {
  private static audioElement: HTMLAudioElement | null = null;
  private static isInitialized = false;

  private static base64ToBlob(base64: string, mimeType: string): Blob {
    const byteCharacters = atob(base64);
    const byteArrays = [];
    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
      const slice = byteCharacters.slice(offset, offset + 512);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }
    return new Blob(byteArrays, { type: mimeType });
  }

  static async initialize(): Promise<void> {
    if (this.isInitialized) return;
    this.audioElement = new Audio();
    this.audioElement.autoplay = false;
    this.isInitialized = true;
    console.log("✅ AudioService Initialized");
  }

  // THIS IS THE CORRECTED FUNCTION
  static async getTextToSpeech(
    text: string
  ): Promise<{ audio_data: string; audio_format: string }> {
    const { data, error } = await supabase.functions.invoke("text-to-speech", {
      body: { text },
    });

    if (error) {
      console.error("TTS Function Invoke Error:", error);
      throw error;
    }
    return data;
  }

  static async playBase64Audio(
    base64Audio: string,
    format: string = "mp3",
    onComplete?: () => void
  ): Promise<void> {
    if (!this.isInitialized || !this.audioElement) {
      console.error("AudioService not initialized.");
      onComplete?.();
      return;
    }

    const audioBlob = this.base64ToBlob(base64Audio, `audio/${format}`);
    const audioUrl = URL.createObjectURL(audioBlob);

    this.audioElement.src = audioUrl;
    this.audioElement.onended = () => {
      URL.revokeObjectURL(audioUrl);
      onComplete?.();
    };
    this.audioElement.onerror = (e) => {
      console.error("Error playing audio:", e);
      onComplete?.();
    };

    try {
      await this.audioElement.play();
    } catch (err) {
      console.error("Failed to play audio:", err);
      onComplete?.();
    }
  }

  static async speakText(text: string, onComplete?: () => void): Promise<void> {
    try {
      console.log(`🔊 Requesting speech for: "${text}"`);
      const ttsResponse = await this.getTextToSpeech(text);
      await this.playBase64Audio(
        ttsResponse.audio_data,
        ttsResponse.audio_format,
        onComplete
      );
    } catch (err) {
      console.error("Error speaking text:", err);
      onComplete?.();
    }
  }
}

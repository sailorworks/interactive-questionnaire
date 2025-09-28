import { useState, useRef, useEffect } from "react";
import { createClient, LiveTranscriptionEvents } from "@deepgram/sdk";
import { DeepgramService } from "@/services/deepgramService";

export const useVoiceAnalysis = () => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Refs for managing state within async callbacks
  const isListeningRef = useRef(false);
  const wsRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const keepAliveIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const stopListening = () => {
    if (!isListeningRef.current) return;
    console.log("🛑 Stopping listening...");
    isListeningRef.current = false;
    setIsListening(false);

    if (keepAliveIntervalRef.current)
      clearInterval(keepAliveIntervalRef.current);
    // Add a check to ensure mediaRecorderRef.current exists before accessing its state
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());

    if (wsRef.current) {
      wsRef.current.finish();
    }

    wsRef.current = null;
    mediaStreamRef.current = null;
    mediaRecorderRef.current = null;
    keepAliveIntervalRef.current = null;
  };

  const startListening = async () => {
    if (isListeningRef.current) return;
    setTranscript("");
    setError(null);
    isListeningRef.current = true;
    setIsListening(true);

    try {
      const token = await DeepgramService.getToken();
      console.log("🔑 Deepgram token acquired");

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const deepgram = createClient(token);
      wsRef.current = deepgram.listen.live({
        model: "nova-2",
        interim_results: true,
        smart_format: true,
        language: "en-US",
      });

      wsRef.current.on(LiveTranscriptionEvents.Open, () => {
        console.log("✅ Deepgram connection opened.");
        const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
        recorder.ondataavailable = (event) => {
          if (event.data.size > 0 && wsRef.current) {
            wsRef.current.send(event.data);
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start(250);

        // Start KeepAlive
        if (keepAliveIntervalRef.current)
          clearInterval(keepAliveIntervalRef.current);
        keepAliveIntervalRef.current = setInterval(() => {
          if (wsRef.current?.getReadyState() === 1) {
            // 1 means OPEN
            wsRef.current.send(JSON.stringify({ type: "KeepAlive" }));
          }
        }, 7000);
      });

      wsRef.current.on(LiveTranscriptionEvents.Transcript, (data: any) => {
        const text = data.channel.alternatives[0].transcript;
        if (text) setTranscript(text);
      });

      wsRef.current.on(LiveTranscriptionEvents.Error, (err: any) => {
        console.error("❌ Deepgram WebSocket Error:", err);
        setError("A transcription error occurred.");
        stopListening();
      });

      wsRef.current.on(LiveTranscriptionEvents.Close, () => {
        console.log("🔒 Deepgram connection closed.");
        stopListening();
      });
    } catch (err: any) {
      console.error("❌ Failed to start listening:", err);
      setError(err.message || "Could not start listening.");
      stopListening();
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopListening();
    };
  }, []);

  return { isListening, transcript, error, startListening, stopListening };
};

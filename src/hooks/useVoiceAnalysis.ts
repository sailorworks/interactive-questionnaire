// in src/hooks/useVoiceAnalysis.ts

import { useState, useRef, useEffect, useCallback } from "react";
import {
  createClient,
  LiveTranscriptionEvents,
  LiveClient,
} from "@deepgram/sdk";
import { DeepgramService } from "@/services/deepgramService";

export const useVoiceAnalysis = () => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isListeningRef = useRef(false);
  // This ref will hold the LiveClient from the SDK
  const deepgramLiveRef = useRef<LiveClient | null>(null);
  // This ref will hold the native WebSocket connection
  const wsConnectionRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const keepAliveIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const stopListening = useCallback(() => {
    if (!isListeningRef.current) return;
    console.log("🛑 Stopping listening...");
    isListeningRef.current = false;
    setIsListening(false);

    if (keepAliveIntervalRef.current) {
      clearInterval(keepAliveIntervalRef.current);
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());

    // Cleanly close the native WebSocket connection
    if (wsConnectionRef.current && wsConnectionRef.current.readyState === 1) {
      // 1 = OPEN
      wsConnectionRef.current.close();
    }

    // Detach the SDK
    if (deepgramLiveRef.current) {
      deepgramLiveRef.current.detach();
    }

    wsConnectionRef.current = null;
    deepgramLiveRef.current = null;
    mediaRecorderRef.current = null;
    mediaStreamRef.current = null;
  }, []);

  const startListening = useCallback(async () => {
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

      // Construct the WebSocket URL with parameters
      const url = new URL("wss://api.deepgram.com/v1/listen");
      url.searchParams.append("model", "nova-2");
      url.searchParams.append("interim_results", "true");
      url.searchParams.append("smart_format", "true");
      url.searchParams.append("language", "en-US");

      // Create the native WebSocket with the correct Authorization header
      const ws = new WebSocket(url.toString(), ["token", token]);
      wsConnectionRef.current = ws;

      ws.onopen = () => {
        console.log("✅ Native WebSocket connection opened.");

        // Create a headless SDK client (no auth needed here)
        const deepgram = createClient("no-key-needed");
        const deepgramLive = deepgram.listen.live({ model: "nova-2" });

        // Attach the SDK to our manually created WebSocket
        deepgramLive.attach(ws);
        deepgramLiveRef.current = deepgramLive;

        // Set up event listeners on the SDK object
        deepgramLive.on(LiveTranscriptionEvents.Transcript, (data: any) => {
          const text = data.channel.alternatives[0].transcript;
          if (text) setTranscript(text);
        });
        deepgramLive.on(LiveTranscriptionEvents.Error, (err: any) => {
          console.error("❌ Deepgram SDK Error:", err);
          setError("A transcription error occurred.");
          stopListening();
        });
        deepgramLive.on(LiveTranscriptionEvents.Close, () => {
          console.log("🔒 Deepgram connection closed by server.");
          if (isListeningRef.current) {
            stopListening();
          }
        });

        // Start sending microphone data
        const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
        recorder.ondataavailable = (event) => {
          if (event.data.size > 0 && ws.readyState === 1) {
            ws.send(event.data);
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start(250);

        // KeepAlive needs to be sent manually now
        if (keepAliveIntervalRef.current)
          clearInterval(keepAliveIntervalRef.current);
        keepAliveIntervalRef.current = setInterval(() => {
          if (ws.readyState === 1) {
            ws.send(JSON.stringify({ type: "KeepAlive" }));
          }
        }, 7000);
      };

      ws.onerror = (err) => {
        console.error("❌ Native WebSocket Error:", err);
        setError("WebSocket connection failed.");
        stopListening();
      };

      ws.onclose = () => {
        console.log("🔒 Native WebSocket connection closed.");
        if (isListeningRef.current) {
          // If it closed unexpectedly
          stopListening();
        }
      };
    } catch (err: any) {
      console.error("❌ Failed to start listening:", err);
      setError(err.message || "Could not start listening.");
      stopListening();
    }
  }, [stopListening]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return { isListening, transcript, error, startListening, stopListening };
};

import { Mic } from "lucide-react";

interface VoiceIndicatorProps {
  isListening: boolean;
}

export const VoiceIndicator = ({ isListening }: VoiceIndicatorProps) => {
  if (!isListening) return null;

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-blue-600 text-white px-6 py-3 rounded-full shadow-lg">
      <div className="relative flex items-center justify-center w-6 h-6">
        {/* Pulsating background animation */}
        <div className="absolute w-full h-full bg-blue-400 rounded-full animate-ping"></div>
        <Mic className="relative w-5 h-5" />
      </div>
      <span className="font-medium text-lg">Listening...</span>
    </div>
  );
};

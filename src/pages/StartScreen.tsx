import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AudioService } from "@/services/audioService";
import { Play } from "lucide-react";

export const StartScreen = () => {
  const [isInitializing, setIsInitializing] = useState(false);
  const navigate = useNavigate();

  const handleStart = async () => {
    setIsInitializing(true);
    // Initialize the audio service. This is critical for iOS.
    await AudioService.initialize();
    // Navigate to the questionnaire page after initialization.
    navigate("/questionnaire/shoulder");
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center text-center p-4">
      <header className="mb-12">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">
          AI-Powered Health Assessment
        </h1>
        <p className="text-xl text-gray-600">
          Let's find out what's going on. Please use your voice to answer the
          questions.
        </p>
      </header>

      <main>
        <button
          onClick={handleStart}
          disabled={isInitializing}
          className="bg-blue-600 text-white font-bold text-xl px-12 py-6 rounded-full shadow-lg hover:bg-blue-700 transition-all duration-300 transform hover:scale-105 flex items-center gap-3 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {isInitializing ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              Initializing...
            </>
          ) : (
            <>
              <Play className="w-7 h-7" />
              Start Assessment
            </>
          )}
        </button>
      </main>

      <footer className="absolute bottom-6 text-gray-500">
        Please ensure you are in a quiet environment.
      </footer>
    </div>
  );
};

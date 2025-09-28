import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { useQuestionnaire } from "@/hooks/useQuestionnaire";
import { useDiagnosisSession } from "@/hooks/useDiagnosisSection";
import { useVoiceAnalysis } from "@/hooks/useVoiceAnalysis";
import { AudioService } from "@/services/audioService";
import { matchAnswer } from "@/lib/answerMatcher";
import { VoiceIndicator } from "@/components/voiceIndicator";

// Define the possible states of our application
type AppState =
  | "LOADING"
  | "SPEAKING"
  | "LISTENING"
  | "PROCESSING"
  | "FINISHED"
  | "ERROR";

export const InteractiveQuestionnaire = () => {
  const params = useParams<{ bodyPart: string }>();
  // Capitalize the first letter to match the database casing.
  const bodyPart = params.bodyPart
    ? params.bodyPart.charAt(0).toUpperCase() + params.bodyPart.slice(1)
    : "Shoulder";

  // Our custom hooks
  const {
    questions,
    loading: questionsLoading,
    error: questionsError,
  } = useQuestionnaire(bodyPart);
  const { createSession, saveResponse, session } = useDiagnosisSession();
  const { isListening, transcript, startListening, stopListening } =
    useVoiceAnalysis();

  // State management
  const [appState, setAppState] = useState<AppState>("LOADING");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, string[]>
  >({});

  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const currentQuestion = questions?.[currentQuestionIndex];

  // Effect to create the session once questions are loaded
  useEffect(() => {
    if (!questionsLoading && questions.length > 0 && !session) {
      createSession(bodyPart).then(() => {
        setAppState("SPEAKING"); // Session created, start the conversation
      });
    }
  }, [questionsLoading, questions, session, bodyPart, createSession]);

  // The main state machine effect
  useEffect(() => {
    if (!currentQuestion) return;

    // --- SPEAKING STATE ---
    if (appState === "SPEAKING") {
      AudioService.speakText(currentQuestion.question_text, () => {
        setAppState("LISTENING"); // When speaking is done, start listening
      });
    }

    // --- LISTENING STATE ---
    if (appState === "LISTENING") {
      if (!isListening) {
        startListening();
      }
    }
  }, [appState, currentQuestion, isListening, startListening]);

  // Effect to process the live transcript
  useEffect(() => {
    if (appState !== "LISTENING" || !transcript || !currentQuestion) return;

    // Reset silence timer on new transcript
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

    const { matchedKeys, command } = matchAnswer(
      transcript,
      currentQuestion.options,
      currentQuestion.allow_multiple_selection
    );

    if (matchedKeys.length > 0) {
      // Update the UI immediately for feedback
      setSelectedOptions((prev) => ({
        ...prev,
        [currentQuestion.id]: matchedKeys,
      }));

      // If it's a single-select question, we can process immediately
      if (!currentQuestion.allow_multiple_selection) {
        setAppState("PROCESSING");
      }
    }

    // If it's multi-select and user says "next", process
    if (command === "next") {
      setAppState("PROCESSING");
    }

    // Set a timer to detect end of speech (silence)
    silenceTimerRef.current = setTimeout(() => {
      if (selectedOptions[currentQuestion.id]?.length > 0) {
        setAppState("PROCESSING");
      }
    }, 2000); // 2 seconds of silence

    return () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    };
  }, [transcript, currentQuestion, appState, selectedOptions]);

  // Effect to handle processing and advancing to the next question
  useEffect(() => {
    if (appState === "PROCESSING") {
      stopListening();
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

      const responseToSave = selectedOptions[currentQuestion.id];
      if (session && currentQuestion && responseToSave) {
        saveResponse(session.id, currentQuestion.id, responseToSave);
      }

      // Move to the next question or finish
      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex((prev) => prev + 1);
        setAppState("SPEAKING");
      } else {
        setAppState("FINISHED");
      }
    }
  }, [appState]);

  // --- UI Rendering ---
  if (questionsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading Questions...
      </div>
    );
  }
  if (questionsError) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-500">
        {questionsError}
      </div>
    );
  }
  if (appState === "FINISHED") {
    return (
      <div className="min-h-screen flex items-center justify-center text-2xl font-bold">
        Thank you for completing the assessment!
      </div>
    );
  }
  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        No questions found.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl text-center">
        <p className="text-xl text-blue-600 font-semibold mb-4">
          Question {currentQuestionIndex + 1} of {questions.length}
        </p>
        <h1 className="text-4xl font-bold text-gray-800 mb-12">
          {currentQuestion.question_text}
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentQuestion.options.map((option) => {
            const isSelected = selectedOptions[currentQuestion.id]?.includes(
              option.key
            );
            return (
              <div
                key={option.key}
                className={`p-6 border-2 rounded-lg text-lg transition-all duration-300 ${
                  isSelected
                    ? "border-blue-500 bg-blue-100 shadow-md scale-105"
                    : "border-gray-300 bg-white"
                }`}
              >
                {option.text}
              </div>
            );
          })}
        </div>

        {currentQuestion.allow_multiple_selection && (
          <p className="text-gray-500 mt-8 text-lg">
            You can say multiple answers. Say "Next" when you are done.
          </p>
        )}
      </div>

      <VoiceIndicator isListening={isListening} />
    </div>
  );
};

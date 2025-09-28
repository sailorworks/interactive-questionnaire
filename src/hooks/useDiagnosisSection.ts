import { useState } from "react";
import { supabase } from "@/services/supabaseClient";

export const useDiagnosisSession = () => {
  const [session, setSession] = useState<{ id: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Function to create a new session
  const createSession = async (bodyPart: string) => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from("diagnosis_sessions")
        .insert({ body_part_name: bodyPart })
        .select("id")
        .single();

      if (error) throw error;
      setSession(data);
      return data;
    } catch (err: any) {
      console.error("Error creating session:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Function to save responses
  const saveResponse = async (
    sessionId: string,
    questionId: string,
    selectedOptions: any
  ) => {
    setLoading(true);
    setError(null);
    try {
      const { error } = await supabase.from("user_responses").insert({
        session_id: sessionId,
        question_id: questionId,
        selected_options: selectedOptions,
      });

      if (error) throw error;
    } catch (err: any) {
      console.error("Error saving response:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return { session, createSession, saveResponse, loading, error };
};

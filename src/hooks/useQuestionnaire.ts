import { useState, useEffect } from "react";
import { supabase } from "@/services/supabaseClient";

// Define a type for our question structure
export interface Question {
  id: string;
  question_text: string;
  order_number: number;
  options: { key: string; text: string }[];
  allow_multiple_selection: boolean;
}

export const useQuestionnaire = (bodyPart: string) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchQuestions = async () => {
      if (!bodyPart) return;

      setLoading(true);
      setError(null);
      try {
        const { data, error } = await supabase
          .from("questions")
          .select("*")
          .eq("body_part_name", bodyPart)
          .order("order_number", { ascending: true });

        if (error) throw error;
        setQuestions(data || []);
      } catch (err: any) {
        console.error("Error fetching questions:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, [bodyPart]);

  return { questions, loading, error };
};

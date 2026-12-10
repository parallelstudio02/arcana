import { z } from "zod";
import { strokeSchema } from "./journal";
export const cardNoteSchema = z.object({
  text: z.string().max(20000),
  strokes: z.array(strokeSchema).max(10000),
  revision: z.number().int().min(0),
});
export type CardNote = z.infer<typeof cardNoteSchema> & {
  updatedAt?: string | null;
};
export type CardHistory = {
  id: string;
  title: string;
  date: string;
  reversed: boolean;
  impressions: string;
  question: string;
  hasQuestionInk: boolean;
  reflection: string;
  hasSketch: boolean;
  notes: string;
  hasCardSketch: boolean;
};

import { tarotCards } from "./tarot";
export const learningSuits = ["Coins", "Cups", "Swords", "Wands", "Major Arcana"];
export const learningCards = learningSuits.flatMap(suit => tarotCards.filter(card => card.suit === suit));
export const suitLessons: Record<string, string> = {
  Coins: "Coins connects to practical life: work, money, home, the body, and what helps you feel secure. Notice how the card describes something you can tend or build.",
  Cups: "Cups explores feelings, relationships, intuition, and care. Notice how emotion moves between people, and whether there is room to receive as well as give.",
  Swords: "Swords explores thoughts, words, decisions, and conflict. Notice what becomes clearer when you separate an assumption from something you know.",
  Wands: "Wands connects to energy, creativity, courage, and action. Notice what motivates you and what makes your effort sustainable.",
  "Major Arcana": "The Major Arcana explores larger life themes and turning points. Start with the scene on your own card and connect its theme to an experience you recognize.",
};
export type LearningRecord = { cardId: string; learnedOn: string };

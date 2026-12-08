import { majorDepth, minorDepth } from "./tarot-depth";
export type TarotCard = {
  id: string;
  name: string;
  suit: string;
  upright: string;
  reversed: string;
  prompt: string;
};
// Original general learning notes, not transcriptions of the deck's guidebook.
const major = [
  [
    "The Fool",
    "Beginnings, curiosity, and the courage to try. Leave room for discovery while staying aware of your surroundings.",
    "Hesitation or a leap without preparation. Consider whether you need a small step or a firmer plan.",
    "Where could I be a beginner today?",
  ],
  [
    "The Magician",
    "Skill, focus, and using what you have. Turn an intention into a practical first action.",
    "Scattered energy or unused abilities. Check that actions match intentions.",
    "What resource am I overlooking?",
  ],
  [
    "The High Priestess",
    "Intuition and quiet observation. Give yourself room to listen before deciding.",
    "Inner signals may be hard to hear. Separate a quiet knowing from fear or expectations.",
    "What do I notice when I pause?",
  ],
  [
    "The Empress",
    "Care, creativity, and growth. Notice what flourishes with patient attention.",
    "Care may be depleted or unevenly shared. Include your own needs in what you nurture.",
    "What would feel nourishing?",
  ],
  [
    "The Emperor",
    "Structure, boundaries, and steady responsibility. A clear framework can support what matters.",
    "Control may be too rigid, or structure may be missing. Seek stability with room to adapt.",
    "Which boundary would support me?",
  ],
  [
    "The Hierophant",
    "Learning, traditions, and guidance. A teacher or familiar practice may offer grounding.",
    "Inherited rules may need examining. Decide which teachings fit your experience.",
    "What am I learning, and from whom?",
  ],
  [
    "The Lovers",
    "Connection, values, and meaningful choice. Seek alignment with what you care about.",
    "Mixed values or a relationship imbalance may need attention. Return to honest communication.",
    "What choice fits my values?",
  ],
  [
    "The Chariot",
    "Direction and purposeful movement. Bring competing impulses toward a shared goal.",
    "Progress may feel forced or directionless. Choose a course you can sustain.",
    "What deserves my focused energy?",
  ],
  [
    "Strength",
    "Quiet courage, patience, and compassion. Gentleness can be a form of strength.",
    "Self-doubt or exhaustion may need care. Rebuild trust with realistic expectations.",
    "Where can I respond gently?",
  ],
  [
    "The Hermit",
    "Reflection, solitude, and personal wisdom. A little distance can clarify your perspective.",
    "Solitude may have become isolation, or reflection may be avoided. Balance quiet with connection.",
    "What becomes clearer in quiet?",
  ],
  [
    "Wheel of Fortune",
    "Cycles and changing circumstances. Notice what you can influence within change.",
    "A repeating pattern or resistance to change may be visible. Choose a grounded response.",
    "Which cycle am I noticing?",
  ],
  [
    "Justice",
    "Fairness and accountability. Consider evidence and the effects of your choices.",
    "An imbalance or avoided responsibility may need a closer look. Seek clarity before judging.",
    "What would a fair response look like?",
  ],
  [
    "The Hanged Man",
    "A pause and a new viewpoint. Let a different angle teach you something.",
    "A pause may feel stuck or an old view hard to release. Make waiting purposeful.",
    "How else could I see this?",
  ],
  [
    "Death",
    "An ending, transition, and space for renewal. Notice what has run its course.",
    "Holding on may make a transition harder. Allow time to acknowledge change.",
    "What am I ready to release?",
  ],
  [
    "Temperance",
    "Balance and a sustainable pace. Small adjustments can bring different needs together.",
    "An uneven pace may feel draining. Look for a workable middle ground.",
    "What would a gentler balance look like?",
  ],
  [
    "The Devil",
    "Attachment and patterns that limit choice. Recognizing a habit opens room to act differently.",
    "A limiting pattern may be loosening or ready to examine. Name a choice that restores agency.",
    "What habit makes me feel less free?",
  ],
  [
    "The Tower",
    "Disruption or a revealing change in perspective. Let new information challenge an unstable assumption.",
    "Change may be resisted or processed inwardly. Look for support while rebuilding.",
    "Which assumption deserves a fresh look?",
  ],
  [
    "The Star",
    "Hope, renewal, and possibility. Make room for practices that restore you.",
    "Hope may feel distant. Begin with a small, concrete source of encouragement.",
    "What helps me feel hopeful?",
  ],
  [
    "The Moon",
    "Uncertainty, imagination, and hidden feelings. Stay curious while checking what you know.",
    "Confusion may be clearing or a worry surfacing. Separate observations from assumptions.",
    "What is known, and what am I imagining?",
  ],
  [
    "The Sun",
    "Warmth, vitality, and clarity. Notice what lets you feel more fully yourself.",
    "Enjoyment may feel muted. Make room for imperfect happiness and small joys.",
    "What small joy can I notice?",
  ],
  [
    "Judgement",
    "Self-review and a thoughtful response to a calling. Consider what you have learned.",
    "Self-criticism or an avoided decision may be loud. Review experience with compassion.",
    "What have I learned about myself?",
  ],
  [
    "The World",
    "Completion and integration. Acknowledge what you have brought together.",
    "A loose end or unfinished transition may remain. Identify what would bring closure.",
    "What deserves recognition or closure?",
  ],
];
const minors: Record<string, [string, string][]> = {
  Wands: [
    [
      "A spark of inspiration and a creative opening. Try a small experiment.",
      "An idea may need time or direction. Rediscover what excites you.",
    ],
    [
      "Planning and choosing a direction. Consider possibilities beyond familiar routines.",
      "Uncertainty may keep a plan small. Revisit your priorities.",
    ],
    [
      "Expansion and looking ahead. Notice early results and prepare for what follows.",
      "Delays may affect a plan. Adjust expectations and check your next step.",
    ],
    [
      "Celebration, belonging, and stability. Acknowledge shared milestones.",
      "Belonging may need tending. Define what makes a space welcoming.",
    ],
    [
      "Competing energies and friction. Differences can reveal room to grow.",
      "Conflict may be avoided or settling. Allow disagreement without losing direction.",
    ],
    [
      "Recognition and earned confidence. Acknowledge the effort behind progress.",
      "Recognition may be missing or too central. Define success for yourself.",
    ],
    [
      "Standing your ground. Choose the priorities worth protecting.",
      "Defensiveness can drain you. Reassess which battles deserve energy.",
    ],
    [
      "Momentum and timely communication. Give fast-moving events direction.",
      "Delays or rushing may scatter effort. Check details and find a steadier pace.",
    ],
    [
      "Resilience and protective boundaries. Respect what experience has taught you.",
      "Weariness may ask for rest. Persistence can include accepting support.",
    ],
    [
      "Responsibility and a heavy load. Check whether commitments are sustainable.",
      "A burden may be ready to share. Identify a responsibility that can change.",
    ],
    [
      "Curiosity and learning by trying. Follow an interest without needing mastery.",
      "Enthusiasm may be scattered. Choose a manageable creative beginning.",
    ],
    [
      "Adventure and bold movement. Give enthusiasm a useful outlet.",
      "Restlessness may need grounding. Consider consequences before acting.",
    ],
    [
      "Warm confidence and independence. Let yourself take up space.",
      "Confidence may feel depleted. Reconnect with what feels authentic.",
    ],
    [
      "Vision and purposeful leadership. Support an idea through generous action.",
      "A vision may be pushed too hard. Lead at a pace others can share.",
    ],
  ],
  Cups: [
    [
      "Emotional openness and fresh connection. Make space to receive care.",
      "Feelings may need a private outlet. Notice what is difficult to express.",
    ],
    [
      "Mutual understanding and reciprocal connection. Look for honest exchange.",
      "A connection may feel uneven. Consider what needs communicating.",
    ],
    [
      "Friendship and shared joy. Let community nourish you.",
      "Social expectations may affect belonging. Seek supportive company.",
    ],
    [
      "Contemplation and reconsidering an offer. Notice what you actually need.",
      "A possibility may be coming into view. Check whether renewed interest feels sincere.",
    ],
    [
      "Disappointment and loss. Allow grief while noticing what remains.",
      "Acceptance may be emerging. Let recovery unfold at your pace.",
    ],
    [
      "Memory, kindness, and familiar comforts. Notice what your past can teach you.",
      "Nostalgia may hold you back. Bring useful memories into the present.",
    ],
    [
      "Possibilities and imagination. Give an appealing idea a reality check.",
      "Choices may be narrowing. Clarify what matters before acting.",
    ],
    [
      "Seeking deeper fulfillment. Recognize when something no longer meets your needs.",
      "Staying or leaving may feel uncertain. Examine what is guiding you.",
    ],
    [
      "Contentment and appreciation. Enjoy what feels fulfilling.",
      "A reward may not feel satisfying. Reconsider what contentment means.",
    ],
    [
      "Belonging and shared well-being. Notice connections that feel like home.",
      "An ideal of harmony may hide different needs. Allow real relationships to be imperfect.",
    ],
    [
      "Emotional curiosity and creative sensitivity. Approach feelings with openness.",
      "Sensitivity may make expression difficult. Find a safe way to name feelings.",
    ],
    [
      "Following a heartfelt idea. Bring imagination into a thoughtful gesture.",
      "An ideal may cloud judgment. Balance a wish with what is possible.",
    ],
    [
      "Compassion and emotional awareness. Listen with care and maintain boundaries.",
      "Emotional overload may need attention. Include yourself in the care you offer.",
    ],
    [
      "Emotional maturity and calm leadership. Make space for feelings without being ruled by them.",
      "Feelings may be suppressed or overwhelming. Seek a grounded way to respond.",
    ],
  ],
  Swords: [
    [
      "A clear insight or fresh decision. Put a useful truth into words.",
      "Unclear communication may need untangling. Check assumptions.",
    ],
    [
      "A pause between choices. Gather information alongside what you feel.",
      "A stalemate may be breaking. Take an honest look at the decision.",
    ],
    [
      "Heartache or a difficult truth. Give yourself compassion while naming what hurts.",
      "Healing may begin or a hurt remain unspoken. Choose a gentle outlet.",
    ],
    [
      "Rest and mental space. A pause can support clearer thinking.",
      "Restlessness or exhaustion may signal a need for a real break.",
    ],
    [
      "Conflict and the cost of winning. Consider what an argument leaves behind.",
      "Repair or release may be possible. Decide what accountability would help.",
    ],
    [
      "A transition toward calmer conditions. Accept support while moving through change.",
      "An unresolved issue may complicate a transition. Decide what to leave behind.",
    ],
    [
      "Strategy and thoughtful action. Check whether your approach fits your values.",
      "Avoidance may be ready to address. Seek a more honest strategy.",
    ],
    [
      "A sense of restriction partly shaped by perspective. Find a small available choice.",
      "A limiting view may be loosening. Practice the agency returning to you.",
    ],
    [
      "Worry and rumination. Distinguish a fear from an established fact.",
      "A worry may ease or need to be spoken. Consider practical reassurance.",
    ],
    [
      "A difficult ending or mental exhaustion. Let an old struggle finish.",
      "Recovery may be unfolding. Take the next step gently.",
    ],
    [
      "Curiosity and learning through questions. Investigate before concluding.",
      "Hasty words may need care. Slow down and verify what you heard.",
    ],
    [
      "Directness and determination. Pair clarity with awareness of others.",
      "Haste may create friction. Breathe before acting on certainty.",
    ],
    [
      "Discernment and honest perspective. Combine independent thought with compassion.",
      "Judgment may be overly harsh. Check whether a boundary needs adjusting.",
    ],
    [
      "Reason and considered authority. Use knowledge responsibly.",
      "Rigid logic may narrow perspective. Leave room for nuance.",
    ],
  ],
  Coins: [
    [
      "A practical opportunity. Support a promising seed with a concrete step.",
      "An opportunity may need planning. Check what would help it take root.",
    ],
    [
      "Balancing responsibilities and adapting. Build flexibility into daily life.",
      "Too many moving parts may overwhelm you. Simplify a commitment.",
    ],
    [
      "Learning and teamwork. Different skills can build something stronger.",
      "Unclear roles may affect collaboration. Clarify expectations.",
    ],
    [
      "Security and conserving resources. Notice what helps you feel stable.",
      "Holding tightly or spending freely may reflect insecurity. Reassess what enough means.",
    ],
    [
      "Scarcity or exclusion. Look for practical support within reach.",
      "Support or recovery may be available. Consider accepting help.",
    ],
    [
      "Giving and receiving. Consider reciprocity and dignity in an exchange.",
      "Support may come with expectations. Review the boundaries around help.",
    ],
    [
      "Patience and reviewing progress. Decide what deserves continued tending.",
      "Effort may feel unrewarded. Reassess the resources you are investing.",
    ],
    [
      "Practice and building a skill. Consistent effort brings quiet progress.",
      "Perfectionism or disengagement may interrupt learning. Return to manageable practice.",
    ],
    [
      "Independence and well-earned comfort. Recognize what supports your life.",
      "Self-worth may be tied to productivity. Reconnect with a personal sense of enough.",
    ],
    [
      "Long-term stability and shared resources. Consider what you are building.",
      "Inherited expectations may need attention. Define security on your own terms.",
    ],
    [
      "A practical learning opportunity. Give a goal a workable first step.",
      "A plan may need focus. Make the next action smaller and clearer.",
    ],
    [
      "Reliability and steady progress. Honor useful routines.",
      "Routine may feel stagnant. Balance consistency with an adjustment.",
    ],
    [
      "Grounded care and resourcefulness. Tend your environment and your needs.",
      "Care responsibilities may drain you. Build support for your well-being.",
    ],
    [
      "Stewardship and practical confidence. Use resources with generosity and care.",
      "Material concerns may take too much space. Reassess lasting security.",
    ],
  ],
};
const ranks = [
  "Ace",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Page",
  "Knight",
  "Queen",
  "King",
];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const prompts: Record<string, string> = {
  Wands: "What gives me energy?",
  Cups: "What am I feeling beneath the surface?",
  Swords: "Which thought needs a closer look?",
  Coins: "What practical support do I need?",
};
export const tarotCards: TarotCard[] = [
  ...major.map(([name, upright, reversed, prompt]) => ({
    id: slug(name),
    name,
    suit: "Major Arcana",
    upright: `${upright} ${majorDepth[name][0]}`,
    reversed: `${reversed} ${majorDepth[name][1]}`,
    prompt,
  })),
  ...Object.entries(minors).flatMap(([suit, meanings]) =>
    ranks.map((rank, i) => ({
      id: slug(`${rank} of ${suit}`),
      name: `${rank} of ${suit}`,
      suit,
      upright: `${meanings[i][0]} ${minorDepth[suit][i][0]}`,
      reversed: `${meanings[i][1]} ${minorDepth[suit][i][1]}`,
      prompt: prompts[suit],
    })),
  ),
];
export const findCard = (id: string) => tarotCards.find((c) => c.id === id);

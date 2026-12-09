import { z } from "zod";
const id=z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/);
export const generalNotesSchema=z.object({
  revision:z.number().int().min(0),
  sections:z.array(z.object({
    id,title:z.string().trim().min(1).max(150),
    groups:z.array(z.object({id,title:z.string().trim().min(1).max(180),pointers:z.array(z.string().max(2500)).max(100)})).min(1).max(50),
  })).min(1).max(20),
}).refine(note=>new Set(note.sections.map(s=>s.id)).size===note.sections.length && note.sections.every(s=>new Set(s.groups.map(g=>g.id)).size===s.groups.length),"Use unique sections and groups.");
export type GeneralNotes= z.infer<typeof generalNotesSchema> & {updatedAt?:string|null};
export type GeneralSection=GeneralNotes["sections"][number];
export const initialGeneralNotes:GeneralSection[] = [
  {
    "id": "section-1",
    "title": "The Four Suits",
    "groups": [
      {
        "id": "section-1-group-1",
        "title": "Cups – Water",
        "pointers": [
          "Element: Water",
          "Represents: Emotions, relationships and feelings.",
          "Area of life: Love, connections, creativity, inspiration and intuition.",
          "Core verb: Feeling.",
          "Symbolic meaning: I Feel – The Heart.",
          "Focus: Emotional experiences, relationships and inner feelings."
        ]
      },
      {
        "id": "section-1-group-2",
        "title": "Pentacles – Earth",
        "pointers": [
          "Element: Earth",
          "Represents: Material possessions, physical reality and achievements.",
          "Area of life: Property, money, finances, health, home, work and security.",
          "Core verb: Having and Building.",
          "Symbolic meaning: I Possess – The Body.",
          "Focus: What you have, what you lack and what you are building."
        ]
      },
      {
        "id": "section-1-group-3",
        "title": "Swords – Air",
        "pointers": [
          "Element: Air",
          "Represents: Thoughts, intellect and mental processes.",
          "Area of life: Decisions, communication, truth, logic, conflict and anxiety.",
          "Core verb: Thinking.",
          "Symbolic meaning: I Think – The Mind.",
          "Focus: Thoughts, beliefs, clarity and overthinking."
        ]
      },
      {
        "id": "section-1-group-4",
        "title": "Wands – Fire",
        "pointers": [
          "Element: Fire",
          "Represents: Energy, passion and willpower.",
          "Area of life: Instinct, ambition, motivation, travel, adventure and inspiration.",
          "Core verb: Doing.",
          "Symbolic meaning: I Desire – The Soul.",
          "Focus: How you channel your energy, pursue your desires and take action."
        ]
      },
      {
        "id": "section-1-group-5",
        "title": "Easy Way to Remember the Suits",
        "pointers": [
          "Swords / Air: I Think – The Mind.",
          "Wands / Fire: I Desire – The Soul.",
          "Pentacles / Earth: I Possess – The Body.",
          "Cups / Water: I Feel – The Heart."
        ]
      }
    ]
  },
  {
    "id": "section-2",
    "title": "Number Meanings – Minor Arcana",
    "groups": [
      {
        "id": "section-2-group-1",
        "title": "Ace (One)",
        "pointers": [
          "Beginnings and new energy.",
          "Opportunities and untapped potential.",
          "Represents the source of each suit's energy.",
          "Asks: What potential do I have? What do I want?"
        ]
      },
      {
        "id": "section-2-group-2",
        "title": "Two",
        "pointers": [
          "Partnerships, balance and division.",
          "Choices, connections and duality.",
          "Represents the basic expression of the suit's energy.",
          "Asks: Is the energy balanced or blocked?"
        ]
      },
      {
        "id": "section-2-group-3",
        "title": "Three",
        "pointers": [
          "Growth, acknowledgment and recognition.",
          "Experiences that strengthen the suit's energy.",
          "Interaction and relationships with others.",
          "Asks: How can I grow and strengthen myself?"
        ]
      },
      {
        "id": "section-2-group-4",
        "title": "Four",
        "pointers": [
          "Stability, structure and boundaries.",
          "Rest, security and taking a pause.",
          "Can represent comfort or stagnation.",
          "Asks: Where am I now? How am I doing?"
        ]
      },
      {
        "id": "section-2-group-5",
        "title": "Five",
        "pointers": [
          "Instability, challenges and conflict.",
          "Discomfort, difficulties and struggles.",
          "Represents challenging experiences.",
          "Asks: What challenge am I facing? What do I need to acknowledge?"
        ]
      },
      {
        "id": "section-2-group-6",
        "title": "Six",
        "pointers": [
          "Harmony, improvement and transition.",
          "Shifts in balance and power.",
          "Connections between past, present and future.",
          "Asks: What have I learned, and what will I do with that knowledge?"
        ]
      },
      {
        "id": "section-2-group-7",
        "title": "Seven",
        "pointers": [
          "Evaluation, decisions and ambitions.",
          "Potential, honesty and self-reflection.",
          "Examining actions, beliefs and feelings.",
          "Asks: Am I being honest with myself? What needs evaluating?"
        ]
      },
      {
        "id": "section-2-group-8",
        "title": "Eight",
        "pointers": [
          "Rewards, progress and transformation.",
          "Taking action and directing energy towards change.",
          "Represents the transformative power of the suit.",
          "Asks: How can I create change and move forward?"
        ]
      },
      {
        "id": "section-2-group-9",
        "title": "Nine",
        "pointers": [
          "Intensity and individual achievement.",
          "Represents accumulated energy and personal experiences.",
          "Can indicate satisfaction or anxiety.",
          "Offers a glimpse of what is coming towards the end of the journey.",
          "Asks: What have I achieved? What is this experience leading towards?"
        ]
      },
      {
        "id": "section-2-group-10",
        "title": "Ten",
        "pointers": [
          "Completion, culmination and endings.",
          "Represents the ultimate outcome of the suit's energy.",
          "Marks the end of one cycle and the beginning of another.",
          "Asks: What has been completed? What comes next?"
        ]
      },
      {
        "id": "section-2-group-11",
        "title": "Number Progression – Quick Reference",
        "pointers": [
          "Ace: Potential and Beginnings.",
          "Two: Partnership and Balance.",
          "Three: Growth and Acknowledgment.",
          "Four: Stability and Boundaries.",
          "Five: Challenges and Conflict.",
          "Six: Harmony and Improvement.",
          "Seven: Evaluation and Decisions.",
          "Eight: Progress and Transformation.",
          "Nine: Intensity and Individual Achievement.",
          "Ten: Completion and New Beginnings."
        ]
      }
    ]
  },
  {
    "id": "section-3",
    "title": "Court Cards – People And Personalities",
    "groups": [
      {
        "id": "section-3-group-1",
        "title": "Page – Earth",
        "pointers": [
          "Element: Earth.",
          "Represents youthful, curious and inexperienced energy.",
          "Embodies the early stages of learning.",
          "Open-minded and full of possibilities.",
          "Can represent a beginner, student or new opportunity.",
          "Keywords: Curiosity, discovery, learning and potential."
        ]
      },
      {
        "id": "section-3-group-2",
        "title": "Knight – Fire",
        "pointers": [
          "Element: Fire.",
          "Represents action, ambition and determination.",
          "Takes the suit's energy to its extreme.",
          "Driven, passionate and action-oriented.",
          "Can become impulsive, excessive or reckless.",
          "Keywords: Action, movement, ambition and intensity."
        ]
      },
      {
        "id": "section-3-group-3",
        "title": "Queen – Water",
        "pointers": [
          "Element: Water.",
          "Represents emotional maturity and intuition.",
          "Understands the suit deeply and intuitively.",
          "Balances personal experiences with understanding others.",
          "Can represent nurturing, empathy and emotional intelligence.",
          "Keywords: Intuition, maturity, nurturing and understanding."
        ]
      },
      {
        "id": "section-3-group-4",
        "title": "King – Air",
        "pointers": [
          "Element: Air.",
          "Represents mastery, authority and control.",
          "Has a sophisticated understanding of the suit.",
          "Knows how to direct and harness its energy.",
          "Can represent leadership and wisdom, or excessive control.",
          "Keywords: Mastery, authority, leadership and control."
        ]
      },
      {
        "id": "section-3-group-5",
        "title": "Court Card Element Reference",
        "pointers": [
          "Page: Earth.",
          "Knight: Fire.",
          "Queen: Water.",
          "King: Air."
        ]
      }
    ]
  },
  {
    "id": "section-4",
    "title": "Yes / No Tarot Reference",
    "groups": [
      {
        "id": "section-4-group-1",
        "title": "Yes Cards",
        "pointers": [
          "All cards are generally considered YES.",
          "Exceptions are cards specifically listed under No, Neutral or Exceptions."
        ]
      },
      {
        "id": "section-4-group-3",
        "title": "No Cards · Swords",
        "pointers": [
          "Three of Swords.",
          "Five of Swords.",
          "Six of Swords.",
          "Seven of Swords.",
          "Eight of Swords.",
          "Nine of Swords.",
          "Ten of Swords.",
          "Knight of Swords."
        ]
      },
      {
        "id": "section-4-group-4",
        "title": "No Cards · Cups",
        "pointers": [
          "Five of Cups.",
          "Seven of Cups.",
          "Eight of Cups."
        ]
      },
      {
        "id": "section-4-group-5",
        "title": "No Cards · Pentacles",
        "pointers": [
          "Five of Pentacles."
        ]
      },
      {
        "id": "section-4-group-6",
        "title": "No Cards · Major Arcana",
        "pointers": [
          "Death.",
          "The Devil.",
          "The Tower.",
          "The Moon."
        ]
      },
      {
        "id": "section-4-group-7",
        "title": "Neutral Cards",
        "pointers": [
          "Four of Swords.",
          "Four of Cups.",
          "The Hermit.",
          "The Hanged Man."
        ]
      },
      {
        "id": "section-4-group-9",
        "title": "Exceptions · Answer Not Yet Known",
        "pointers": [
          "Two of Swords: The answer is not yet known.",
          "Ten of Wands: The answer is not yet known."
        ]
      },
      {
        "id": "section-4-group-10",
        "title": "Exceptions · Conditional Yes – Must Fight for Your Prize",
        "pointers": [
          "Five of Wands: The answer is YES, but you must fight for your prize.",
          "Seven of Wands: The answer is YES, but you must fight for your prize."
        ]
      }
    ]
  },
  {
    "id": "section-5",
    "title": "Quick Reference Summary",
    "groups": [
      {
        "id": "section-5-group-1",
        "title": "Suits",
        "pointers": [
          "Cups = Water = Feel = Heart = Emotions and Relationships.",
          "Pentacles = Earth = Possess = Body = Money, Property and Material Security.",
          "Swords = Air = Think = Mind = Thoughts and Decisions.",
          "Wands = Fire = Desire = Soul = Passion, Energy and Action."
        ]
      },
      {
        "id": "section-5-group-2",
        "title": "Court Cards",
        "pointers": [
          "Page = Earth = Beginner.",
          "Knight = Fire = Doer.",
          "Queen = Water = Nurturer.",
          "King = Air = Master."
        ]
      },
      {
        "id": "section-5-group-3",
        "title": "Numbers",
        "pointers": [
          "Ace = Beginnings.",
          "Two = Partnership.",
          "Three = Growth.",
          "Four = Stability.",
          "Five = Challenges.",
          "Six = Harmony.",
          "Seven = Evaluation.",
          "Eight = Progress.",
          "Nine = Intensity.",
          "Ten = Completion."
        ]
      },
      {
        "id": "section-5-group-4",
        "title": "Yes / No",
        "pointers": [
          "Yes = All cards except listed No, Neutral and Exceptions.",
          "No = Specific Swords, Cups, Pentacles and Major Arcana listed above.",
          "Neutral = Four of Swords, Four of Cups, The Hermit and The Hanged Man.",
          "Uncertain = Two of Swords and Ten of Wands.",
          "Conditional Yes = Five of Wands and Seven of Wands."
        ]
      }
    ]
  }
];

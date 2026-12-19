import type { ObservatoryMode } from "@/lib/observatory-mode";

/**
 * Authored guide content for the Assistant app. It is fixed text, not a model
 * output: every statement describes how the Observatory itself behaves, and
 * nothing here makes a claim about a project. Destinations are command IDs;
 * the app offers one only when that command exists in the current mode, so a
 * guide can never point at an app the visitor cannot open.
 */

export interface GuideDestination {
  /** A shell command ID, such as "projects.open". */
  readonly command: string;
  /** Why to go there, in this mode's voice. */
  readonly why: string;
}

export interface GuideQuestion {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export interface GuideContent {
  /** Eyebrow naming the lens. Naming may vary by mode. */
  readonly label: string;
  readonly intro: string;
  readonly destinations: readonly GuideDestination[];
  readonly questions: readonly GuideQuestion[];
}

/** Said in every mode: the chat area is reserved, not connected. */
export const CHAT_QUESTION: GuideQuestion = {
  id: "live-chat",
  question: "Is there a live chat?",
  answer:
    "Not yet. The area marked Live chat is reserved for it. Until it is connected, this guide answers only from the fixed text on this page.",
};

const MODES_QUESTION: GuideQuestion = {
  id: "modes",
  question: "What changes when I switch mode?",
  answer:
    "Presentation, emphasis and depth. The project facts are the same in every mode. Use the mode switch in the status bar to change.",
};

export const RESUME_LINK = {
  label: "Resume (PDF)",
  why: "The resume, as a file.",
} as const;

export const GUIDE_CONTENT: Readonly<Record<ObservatoryMode, GuideContent>> = {
  recruiter: {
    label: "Get help",
    intro:
      "A short guide to this portfolio. Start with the work, then check the evidence behind it.",
    destinations: [
      {
        command: "projects.open",
        why: "The work itself. Each project opens to its own detail.",
      },
      {
        command: "certifications.open",
        why: "Competition and award records, each marked verified or not.",
      },
      {
        command: "profile.open",
        why: "The engineer behind the work.",
      },
    ],
    questions: [
      {
        id: "quick-look",
        question: "I only have a minute. Where do I look?",
        answer:
          "Open Projects for the work, then Credentials for what is recorded and whether it is verified. The resume is linked above.",
      },
      {
        id: "deployed",
        question: "Is every project deployed?",
        answer:
          "Not necessarily. A hosted project carries a caption, either Verified live or URL recorded. Read URL recorded as a link on file, not a confirmed deployment.",
      },
      MODES_QUESTION,
      CHAT_QUESTION,
    ],
  },

  explorer: {
    label: "Observatory guide",
    intro:
      "Where things are and how they connect. Wander freely; every route here is reversible.",
    destinations: [
      {
        command: "discover.open",
        why: "Search and filter every project by kind, technology and status.",
      },
      {
        command: "journey.open",
        why: "How the scope of the work widened, as a scroll story.",
      },
      {
        command: "projects.open",
        why: "The full project index and each project's detail.",
      },
      {
        command: "lab.open",
        why: "Active, deferred, planned and experimental work.",
      },
      {
        command: "terminal.open",
        why: "List and search projects from a command line.",
      },
    ],
    questions: [
      {
        id: "by-technology",
        question: "How do I find work by technology?",
        answer:
          "Open Discover. It filters by kind, technology and status, and each project lists its related work.",
      },
      {
        id: "journey",
        question: "What is the Journey?",
        answer:
          "A scroll story of how the scope of the work widened, told from the Profile's own content.",
      },
      {
        id: "lab",
        question: "What is in the Lab?",
        answer:
          "Work that is active, deferred, planned or experimental, with its state taken from the project data.",
      },
      {
        id: "dock",
        question: "Can I rearrange the dock?",
        answer:
          "Yes. Focus an icon and press Alt with an arrow key. Trash and Commands stay at the end.",
      },
      MODES_QUESTION,
      CHAT_QUESTION,
    ],
  },

  engineer: {
    label: "System assistant",
    intro:
      "How this system is put together, and how to read what it shows you.",
    destinations: [
      {
        command: "engine-room.open",
        why: "Follow an engineering question, or inspect one project rung by rung.",
      },
      {
        command: "projects.open",
        why: "The project index. Detail shows the deepest view in this mode.",
      },
      {
        command: "certifications.open",
        why: "Credential records with their verification reference and provenance.",
      },
      {
        command: "terminal.open",
        why: "The full command set over what the session holds.",
      },
    ],
    questions: [
      {
        id: "labels",
        question: "What do the evidence labels mean?",
        answer:
          "Verified in source: read in the cited file at the pinned revision. Authored explanation: the owner's reading, taken from the cited story. Modeled: an explanation of the rules, with nothing executing. No claim is labeled observed.",
      },
      {
        id: "model-view",
        question: "Is a model view a live simulation?",
        answer:
          "No. A modeled frame explains how the rules behave. Nothing is running behind it, so do not read it as a runtime result.",
      },
      {
        id: "commands",
        question: "What is the fastest way to move around?",
        answer:
          "The command palette (Ctrl+K, or ⌘K on a Mac) opens any app or project by name. The Terminal does the same from a command line.",
      },
      {
        id: "unverified",
        question: "How do I tell a verified credential from an unverified one?",
        answer:
          "Each record states its verification. In this mode it also shows the reference and where the record came from.",
      },
      MODES_QUESTION,
      CHAT_QUESTION,
    ],
  },
};

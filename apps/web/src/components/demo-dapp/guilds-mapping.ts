/**
 * Demo dApp data — fictional "ChessGuild" matches each archetype to a
 * roleplay guild. Hardcoded English; this represents how a third-party
 * dapp would use Personality archetypes for community gating.
 */

export interface DemoGuild {
  name: string;
  motto: string;
  members: number;
  accent: string;
}

export const ARCHETYPE_GUILDS: Record<string, DemoGuild> = {
  combattant: {
    name: "Order of the Last Stand",
    motto: "We never resign. Together.",
    members: 47,
    accent: "#ef4444",
  },
  philosophe: {
    name: "The Long Game Society",
    motto: "Patience finds the path.",
    members: 62,
    accent: "#8b5cf6",
  },
  chirurgien: {
    name: "The Precision Lodge",
    motto: "Cut where it matters.",
    members: 31,
    accent: "#06b6d4",
  },
  intuitif: {
    name: "The Free Hand Coven",
    motto: "We don't analyze. We feel.",
    members: 84,
    accent: "#ec4899",
  },
  theoricien: {
    name: "The Open Book Circle",
    motto: "Theory is freedom.",
    members: 53,
    accent: "#f59e0b",
  },
  barbare: {
    name: "The King-Hunters Pact",
    motto: "Their king should fear us.",
    members: 38,
    accent: "#dc2626",
  },
  fantome: {
    name: "The Endgame Specters",
    motto: "We strangle quietly.",
    members: 25,
    accent: "#64748b",
  },
  sniper: {
    name: "The Final Promise",
    motto: "Every move kept.",
    members: 19,
    accent: "#10b981",
  },
  anarchiste: {
    name: "The Chaos Communion",
    motto: "Order is overrated.",
    members: 71,
    accent: "#a855f7",
  },
};

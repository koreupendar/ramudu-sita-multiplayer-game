/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Role = 'RAMA' | 'SITA' | 'LAKSHMANA' | 'HANUMAN' | 'BHARATA' | 'RAVANA';

export interface RoleConfig {
  role: Role;
  name: string;
  title: string;
  points: number; // For non-Rama/Sita players OR base card scores
  description: string;
  color: string;
  borderColor: string;
  glowColor: string;
}

export interface Player {
  id: string;
  name: string;
  isBot: boolean;
  role: Role | null;
  isRevealed: boolean; // Has the card been revealed (for screen handovers)
  currentScore: number;
  totalScore: number;
  history: { round: number; role: Role; pointsAdded: number }[];
}

export interface Round {
  roundNumber: number;
  ramaPlayerId: string;
  sitaPlayerId: string;
  guessedPlayerId: string | null;
  isCorrect: boolean | null;
  scores: Record<string, number>; // playerId -> points this round
}

export type GamePhase = 'SETUP' | 'HANDOVER' | 'DEDUCTION' | 'RESULT' | 'SUMMARY';

export interface GameSettings {
  numberOfRounds: number;
  maxPlayers: number;
  roomPassword?: string;
  privacy: 'PUBLIC' | 'PRIVATE';
}

// Guild System specific models
export type GuildRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export type GuildMatchType = 'INTERNAL' | 'TEAM_VS_TEAM' | 'FRIENDLY' | 'RANKED' | 'TOURNAMENT';

export interface GuildMember {
  id: string;
  name: string;
  role: GuildRole;
  isOnline: boolean;
  joinedAt: string;
  level: number;
  trophies: number;
}

export interface GuildChat {
  id: string;
  senderName: string;
  senderRole?: GuildRole;
  message: string;
  timestamp: string;
  isSystem?: boolean;
  isInvite?: boolean;
  inviteLobbyId?: string;
  matchType?: GuildMatchType;
  emoji?: string;
}

export interface GuildLobbyParticipant {
  id: string;
  name: string;
  isReady: boolean;
}

export interface GuildMatchLobby {
  id: string;
  creatorId: string;
  creatorName: string;
  matchType: GuildMatchType;
  status: 'PENDING' | 'LAUNCHED';
  participants: GuildLobbyParticipant[];
}

export interface GuildConfig {
  id: string;
  name: string;
  tag: string; // 2-5 characters
  logo: string; // Tailwind color/icon key or emoji representative
  description: string;
  code: string; // Auto-generated unique ID
  isPublic: boolean;
  maxMembers: number;
  points: number;
  totalWins: number;
  matchesPlayed: number;
  rank: number;
  winRate: number;
}

export interface GuildJoinRequest {
  id: string;
  name: string;
  level: number;
  requestedAt: string;
}

// Blueprint documentation structures
export type BlueprintTab = 'OVERVIEW' | 'SRS' | 'ARCHITECTURE' | 'DATABASE' | 'OFFLINE' | 'UI_UX' | 'ROADMAP' | 'TESTING_DEPLOY' | 'GUILD_ARCH';

export interface DocSection {
  id: string;
  title: string;
  content: string;
}

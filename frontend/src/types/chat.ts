export type ChatScope = 'GLOBAL' | 'TEAM' | 'PRIVATE';

export interface ChatMessagePayload {
  id: string;
  matchId: string;
  stage: 'SWAMP' | 'CIRCO';
  scope: ChatScope;
  senderId: string;
  senderName: string;
  teamId: string | null;
  teamName: string | null;
  recipientId: string | null;
  recipientName: string | null;
  content: string;
  createdAt: string;
}

export interface ChatPlayerOption {
  userId: string;
  name: string;
  teamId: string;
  teamName: string;
  teamColor?: string;
}

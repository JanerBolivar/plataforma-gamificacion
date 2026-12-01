import { Client, Room } from 'colyseus';
import { prisma } from '../config/prisma.js';

export interface ChatParticipantInfo {
  sessionId: string;
  userId: string;
  name: string;
  teamId: string;
  teamName: string;
}

export interface ChatPayloadInput {
  content?: string;
  recipientUserId?: string;
}

export interface ChatMessageBroadcast {
  id: string;
  matchId: string;
  stage: 'SWAMP' | 'CIRCO';
  scope: 'GLOBAL' | 'TEAM' | 'PRIVATE';
  senderId: string;
  senderName: string;
  teamId: string | null;
  teamName: string | null;
  recipientId: string | null;
  recipientName: string | null;
  content: string;
  createdAt: string;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Procesa, persiste en base de datos y enruta mensajes de chat dentro de una sala (Pantano o Circo).
 * Soporta chat global de isla, /team <mensaje> y /msg <usuario> <mensaje>.
 */
export async function handleRoomChatMessage(params: {
  room: Room<any>;
  client: Client;
  matchId: string;
  stage: 'SWAMP' | 'CIRCO';
  players: Iterable<ChatParticipantInfo>;
  data: ChatPayloadInput;
}): Promise<void> {
  const { room, client, matchId, stage, players, data } = params;

  const playersList = Array.from(players);
  const sender = playersList.find((p) => p.sessionId === client.sessionId);
  if (!sender || !sender.userId) return;

  const rawText = typeof data?.content === 'string' ? data.content.trim() : '';
  if (!rawText) return;

  if (rawText.length > 160) {
    client.send('chat_error', {
      message: 'El mensaje no puede superar los 160 caracteres.',
    });
    return;
  }

  let scope: 'GLOBAL' | 'TEAM' | 'PRIVATE' = 'GLOBAL';
  let finalContent = rawText;
  let recipient: ChatParticipantInfo | undefined;

  const lower = rawText.toLowerCase();

  if (lower === '/team' || lower.startsWith('/team ')) {
    scope = 'TEAM';
    finalContent = rawText.slice(5).trim();
    if (!finalContent) {
      client.send('chat_error', {
        message: 'Escribe un mensaje despues de /team.',
      });
      return;
    }
  } else if (lower === '/msg' || lower.startsWith('/msg ')) {
    scope = 'PRIVATE';
    const afterCmd = rawText.slice(4).trim();
    if (!afterCmd) {
      client.send('chat_error', {
        message: 'Uso: /msg <nombre de usuario> <mensaje>',
      });
      return;
    }

    const candidates = playersList.filter((p) => p.userId !== sender.userId);

    // 1. Si el frontend envio el recipientUserId desde el autocompletado
    if (data?.recipientUserId) {
      recipient = candidates.find((p) => p.userId === data.recipientUserId);
      if (recipient) {
        const quotedPrefix = `"${recipient.name}"`;
        if (afterCmd.toLowerCase().startsWith(quotedPrefix.toLowerCase())) {
          finalContent = afterCmd.slice(quotedPrefix.length).trim();
        } else if (
          normalizeText(afterCmd).startsWith(normalizeText(recipient.name))
        ) {
          finalContent = afterCmd.slice(recipient.name.length).trim();
        } else {
          finalContent = afterCmd;
        }
      }
    }

    // 2. Fallback: resolver por nombre entre comillas o coincidencia mas larga al inicio
    if (!recipient) {
      const quotedMatch = afterCmd.match(/^"([^"]+)"\s*(.*)$/);
      if (quotedMatch) {
        const targetName = normalizeText(quotedMatch[1]);
        recipient = candidates.find(
          (p) => normalizeText(p.name) === targetName
        );
        finalContent = quotedMatch[2].trim();
      } else {
        const normalizedAfter = normalizeText(afterCmd);
        const sortedByNameLen = [...candidates].sort(
          (a, b) => b.name.length - a.name.length
        );

        for (const candidate of sortedByNameLen) {
          const normName = normalizeText(candidate.name);
          if (
            normalizedAfter === normName ||
            normalizedAfter.startsWith(`${normName} `)
          ) {
            recipient = candidate;
            finalContent = afterCmd.slice(candidate.name.length).trim();
            break;
          }
        }
      }
    }

    if (!recipient) {
      client.send('chat_error', {
        message: 'Usuario no encontrado o no conectado en esta sala.',
      });
      return;
    }

    if (!finalContent) {
      client.send('chat_error', {
        message: `Escribe un mensaje para ${recipient.name}.`,
      });
      return;
    }
  } else if (rawText.startsWith('/')) {
    client.send('chat_error', {
      message: 'Comando no reconocido. Usa /team <mensaje> o /msg <usuario> <mensaje>.',
    });
    return;
  }

  const nowIso = new Date().toISOString();
  const teamIdForDb = sender.teamId && sender.teamId !== 'admin' ? sender.teamId : null;
  const teamNameForDb = sender.teamName || null;

  let persistedId = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  try {
    const saved = await prisma.chatMessage.create({
      data: {
        matchId,
        stage,
        scope,
        senderId: sender.userId,
        senderName: sender.name,
        teamId: teamIdForDb,
        teamName: teamNameForDb,
        recipientId: recipient ? recipient.userId : null,
        recipientName: recipient ? recipient.name : null,
        content: finalContent,
      },
      select: {
        id: true,
        createdAt: true,
      },
    });
    persistedId = saved.id;
  } catch (err) {
    console.error('[ERROR] No se pudo persistir el mensaje de chat en PostgreSQL:', err);
  }

  const broadcastPayload: ChatMessageBroadcast = {
    id: persistedId,
    matchId,
    stage,
    scope,
    senderId: sender.userId,
    senderName: sender.name,
    teamId: teamIdForDb,
    teamName: teamNameForDb,
    recipientId: recipient ? recipient.userId : null,
    recipientName: recipient ? recipient.name : null,
    content: finalContent,
    createdAt: nowIso,
  };

  if (scope === 'GLOBAL') {
    room.broadcast('chat_message', broadcastPayload);
    return;
  }

  if (scope === 'TEAM') {
    const targetSessions = new Set(
      playersList
        .filter((p) => p.teamId === sender.teamId)
        .map((p) => p.sessionId)
    );
    targetSessions.add(client.sessionId);

    for (const c of room.clients) {
      if (targetSessions.has(c.sessionId)) {
        c.send('chat_message', broadcastPayload);
      }
    }
    return;
  }

  // PRIVATE
  const targetSessions = new Set<string>([client.sessionId]);
  if (recipient) {
    for (const p of playersList) {
      if (p.userId === recipient.userId) {
        targetSessions.add(p.sessionId);
      }
    }
  }

  for (const c of room.clients) {
    if (targetSessions.has(c.sessionId)) {
      c.send('chat_message', broadcastPayload);
    }
  }
}

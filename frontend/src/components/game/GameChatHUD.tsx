import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare, Send, Users, Lock, Globe } from 'lucide-react';
import { ChatMessagePayload, ChatPlayerOption } from '../../types/chat';
import { isEditableKeyboardTarget } from '../../utils/keyboard';

export interface GameChatEntry {
  id: string;
  kind: 'message' | 'error';
  message?: ChatMessagePayload;
  errorText?: string;
}

interface GameChatHUDProps {
  messages: GameChatEntry[];
  players: ChatPlayerOption[];
  currentUserId?: string;
  disabled?: boolean;
  onSendMessage: (content: string, recipientUserId?: string) => void;
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export const GameChatHUD: React.FC<GameChatHUDProps> = ({
  messages,
  players,
  currentUserId,
  disabled = false,
  onSendMessage,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [selectedRecipient, setSelectedRecipient] = useState<ChatPlayerOption | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const MAX_MESSAGE_LENGTH = 160;

  // Abrir chat con Enter cuando no hay otro campo editable enfocado
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (disabled || isOpen) return;
      if (e.key !== 'Enter') return;
      if (isEditableKeyboardTarget(e.target)) return;

      e.preventDefault();
      e.stopPropagation();

      if (document.pointerLockElement) {
        try {
          document.exitPointerLock();
        } catch {
          // Ignorar si pointer lock no esta activo
        }
      }

      setIsOpen(true);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [disabled, isOpen]);

  // Auto-scroll al ultimo mensaje
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  // Cerrar el chat al hacer clic fuera del contenedor (ej. en la pantalla del juego)
  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeChat();
      }
    };

    document.addEventListener('mousedown', handleOutsideMouseDown, true);
    return () => {
      document.removeEventListener('mousedown', handleOutsideMouseDown, true);
    };
  }, [isOpen]);

  // Detectar autocompletado de /msg <usuario>
  const msgSuggestions = useMemo(() => {
    if (!isOpen) return [];
    const match = inputValue.match(/^\/msg\s+(.*)$/i);
    if (!match) return [];

    const afterCmd = match[1];
    if (
      selectedRecipient &&
      normalizeSearch(afterCmd).startsWith(normalizeSearch(selectedRecipient.name))
    ) {
      return [];
    }

    const query = normalizeSearch(afterCmd);
    return players
      .filter((p) => p.userId !== currentUserId)
      .filter((p) => !query || normalizeSearch(p.name).includes(query))
      .slice(0, 6);
  }, [isOpen, inputValue, players, currentUserId, selectedRecipient]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [msgSuggestions.length, inputValue]);

  const closeChat = () => {
    setIsOpen(false);
    setInputValue('');
    setSelectedRecipient(null);
    inputRef.current?.blur();
  };

  const applyRecipientSuggestion = (player: ChatPlayerOption) => {
    setSelectedRecipient(player);
    setInputValue(`/msg ${player.name} `);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleSubmit = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) {
      closeChat();
      return;
    }

    // Si el usuario esta escribiendo /msg <parcial> y hay sugerencia activa sin mensaje, autocompletar primero
    if (msgSuggestions.length > 0 && !selectedRecipient) {
      const target = msgSuggestions[highlightedIndex] || msgSuggestions[0];
      if (target) {
        applyRecipientSuggestion(target);
        return;
      }
    }

    onSendMessage(trimmed, selectedRecipient?.userId);
    closeChat();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeChat();
      return;
    }

    if (msgSuggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % msgSuggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev - 1 + msgSuggestions.length) % msgSuggestions.length);
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const target = msgSuggestions[highlightedIndex] || msgSuggestions[0];
        if (target) {
          applyRecipientSuggestion(target);
        }
        return;
      }
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleSubmit();
    }
  };

  const visibleMessages = isOpen ? messages.slice(-50) : messages.slice(-5);

  const renderEntry = (entry: GameChatEntry) => {
    if (entry.kind === 'error') {
      return (
        <div key={entry.id} className="text-[11px] leading-snug text-rose-400">
          {entry.errorText}
        </div>
      );
    }

    const msg = entry.message;
    if (!msg) return null;

    let scopeBadge = (
      <span className="inline-flex items-center gap-0.5 rounded bg-zinc-800 px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-zinc-300">
        <Globe className="h-2.5 w-2.5" />
        Isla
      </span>
    );

    if (msg.scope === 'TEAM') {
      scopeBadge = (
        <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-300">
          <Users className="h-2.5 w-2.5" />
          Equipo
        </span>
      );
    } else if (msg.scope === 'PRIVATE') {
      const isMine = msg.senderId === currentUserId;
      scopeBadge = (
        <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-300">
          <Lock className="h-2.5 w-2.5" />
          {isMine ? `Para ${msg.recipientName || 'Jugador'}` : 'Privado'}
        </span>
      );
    }

    const lineColorClass =
      msg.scope === 'TEAM'
        ? 'text-emerald-300'
        : msg.scope === 'PRIVATE'
          ? 'text-yellow-300'
          : 'text-zinc-100';

    const secondaryColorClass =
      msg.scope === 'TEAM'
        ? 'text-emerald-400/80'
        : msg.scope === 'PRIVATE'
          ? 'text-yellow-400/80'
          : 'text-zinc-400';

    return (
      <div key={entry.id} className={`text-xs leading-snug break-words ${lineColorClass}`}>
        <span className="mr-1.5 inline-flex align-middle">{scopeBadge}</span>
        <span className="font-semibold">{msg.senderName}</span>
        {msg.teamName && msg.scope !== 'PRIVATE' && (
          <span className={`ml-1 text-[10px] ${secondaryColorClass}`}>({msg.teamName})</span>
        )}
        <span className={`mx-1 ${secondaryColorClass}`}>:</span>
        <span>{msg.content}</span>
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      className={`fixed bottom-20 left-5 z-20 flex w-[22rem] max-w-[calc(100vw-2.5rem)] flex-col gap-1.5 ${
        isOpen ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Historial de mensajes */}
      {(visibleMessages.length > 0 || isOpen) && (
        <div
          ref={listRef}
          className={`flex max-h-48 flex-col gap-1 overflow-y-auto rounded-lg border px-3 py-2 backdrop-blur-md transition-colors ${
            isOpen
              ? 'border-zinc-700/80 bg-zinc-950/90 shadow-2xl'
              : 'border-zinc-800/50 bg-zinc-950/55'
          }`}
        >
          {visibleMessages.length === 0 ? (
            <p className="text-[11px] text-zinc-400">
              No hay mensajes aun. Escribe para hablar con toda la isla, usa <span className="font-mono text-emerald-300">/team</span> o <span className="font-mono text-amber-300">/msg</span>.
            </p>
          ) : (
            visibleMessages.map(renderEntry)
          )}
        </div>
      )}

      {/* Indicador compacto cuando el chat esta cerrado */}
      {!isOpen && !disabled && (
        <div className="inline-flex w-fit items-center gap-1.5 rounded-md border border-zinc-800/70 bg-zinc-950/65 px-2.5 py-1 text-[11px] text-zinc-300 backdrop-blur-sm">
          <MessageSquare className="h-3 w-3 text-zinc-400" />
          <span>Presiona</span>
          <kbd className="rounded border border-zinc-700 bg-zinc-900 px-1 py-0.5 font-mono text-[10px] text-zinc-100">
            Enter
          </kbd>
          <span>para chatear</span>
        </div>
      )}

      {/* Caja de entrada + sugerencias de /msg */}
      {isOpen && (
        <div className="relative flex flex-col gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950/95 p-2 shadow-2xl backdrop-blur-md">
          {/* Lista de sugerencias para /msg */}
          {msgSuggestions.length > 0 && (
            <div className="absolute bottom-full left-0 right-0 mb-1.5 overflow-hidden rounded-lg border border-zinc-700 bg-zinc-950/95 shadow-2xl backdrop-blur-md">
              <div className="border-b border-zinc-800 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                Sugerencias de usuario (Tab o clic)
              </div>
              <div className="max-h-40 overflow-y-auto py-1">
                {msgSuggestions.map((player, index) => (
                  <button
                    key={player.userId}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applyRecipientSuggestion(player);
                    }}
                    className={`flex w-full items-center justify-between px-2.5 py-1.5 text-left text-xs transition-colors ${
                      index === highlightedIndex
                        ? 'bg-zinc-800 text-white'
                        : 'text-zinc-300 hover:bg-zinc-900'
                    }`}
                  >
                    <span className="font-medium">{player.name}</span>
                    <span className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: player.teamColor || '#3b82f6' }}
                      />
                      {player.teamName}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Atajos rapidos de alcance */}
          <div className="flex items-center gap-1.5 text-[10px] text-zinc-400">
            <button
              type="button"
              onClick={() => {
                setSelectedRecipient(null);
                setInputValue((prev) =>
                  prev.replace(/^\/(team|msg)\s*/i, '')
                );
                inputRef.current?.focus();
              }}
              className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 text-zinc-300 hover:bg-zinc-800"
            >
              Isla
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedRecipient(null);
                setInputValue((prev) =>
                  prev.toLowerCase().startsWith('/team ') ? prev : `/team ${prev.replace(/^\/msg\s*/i, '')}`
                );
                inputRef.current?.focus();
              }}
              className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-emerald-300 hover:bg-emerald-500/20"
            >
              /team
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedRecipient(null);
                setInputValue('/msg ');
                inputRef.current?.focus();
              }}
              className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-amber-300 hover:bg-amber-500/20"
            >
              /msg
            </button>
            <span className="ml-auto text-[10px] text-zinc-500">
              {inputValue.length}/{MAX_MESSAGE_LENGTH} · Esc para cerrar
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <input
              ref={inputRef}
              data-game-chat-input="true"
              type="text"
              value={inputValue}
              maxLength={MAX_MESSAGE_LENGTH}
              onChange={(e) => {
                const next = e.target.value;
                setInputValue(next);
                if (
                  selectedRecipient &&
                  !normalizeSearch(next).startsWith(
                    normalizeSearch(`/msg ${selectedRecipient.name}`)
                  )
                ) {
                  setSelectedRecipient(null);
                }
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="Escribe un mensaje, /team o /msg..."
              className="h-8 flex-1 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-zinc-100 text-zinc-950 transition-colors hover:bg-zinc-200"
              title="Enviar mensaje"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

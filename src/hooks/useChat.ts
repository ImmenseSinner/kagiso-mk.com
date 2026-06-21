/**
 * useChat — manages the enquiry chat session state.
 */
import { useState, useCallback, useRef } from 'react';
import { chatApi } from '../api/chat';
import type { ChatMsg } from '../types';

export function useChat() {
  const [messages, setMessages] = useState<ChatMsg[]>([
    { sender: 'ai', message: "Hi there! 👋 I'm the KG's Computer Services assistant. Ask me about services, prices, courses, appointments or payments." },
  ]);
  const [loading, setLoading] = useState(false);
  const sessionId = useRef<string | undefined>(undefined);

  const send = useCallback(async (text: string, meta?: { name?: string; email?: string; phone?: string }) => {
    if (!text.trim() || loading) return;
    setMessages((m) => [...m, { sender: 'customer', message: text.trim() }]);
    setLoading(true);
    try {
      const res = await chatApi.send({ message: text.trim(), sessionId: sessionId.current, ...meta });
      sessionId.current = res.data.sessionId;
      setMessages((m) => [...m, { sender: 'ai', message: res.data.reply }]);
      return res.data;
    } catch {
      setMessages((m) => [...m, { sender: 'ai', message: '⚠️ Connection problem. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  }, [loading]);

  return { messages, loading, send, sessionId: sessionId.current };
}

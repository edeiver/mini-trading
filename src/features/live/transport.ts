// The wire under the socket client: a tiny interface (so tests can fake it) and the real one over
// the global WebSocket of React Native. Nothing else in the app touches `WebSocket` directly.
import { getBaseUrl } from '../../services/http';

export type TransportHandlers = {
  onOpen: () => void;
  onMessage: (text: string) => void;
  /** Called for a failed attempt, an error or a close: the caller does not need to tell them apart. */
  onClose: () => void;
};

export type Transport = {
  send: (text: string) => void;
  /** Detaches the handlers first, so nothing fires after this call. */
  close: () => void;
};

export type CreateTransport = (url: string, handlers: TransportHandlers) => Transport;

/** `ws://<dev machine host>:3000/ws`: the same host as REST. Throws `ConfigError` when it is unknown. */
export function getSocketUrl(): string {
  return `${getBaseUrl().replace(/^http/, 'ws')}/ws`;
}

export const createWebSocketTransport: CreateTransport = (url, { onOpen, onMessage, onClose }) => {
  const socket = new WebSocket(url);
  socket.onopen = onOpen;
  socket.onmessage = (event) => {
    if (typeof event.data === 'string') onMessage(event.data);
  };
  socket.onerror = onClose;
  socket.onclose = onClose;

  return {
    send: (text) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(text);
    },
    close: () => {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      socket.close();
    },
  };
};

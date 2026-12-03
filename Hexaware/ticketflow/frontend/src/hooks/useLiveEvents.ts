import { useEffect } from "react";
import { api } from "../api";
import { useStore } from "../store";

/**
 * Keeps one authenticated WebSocket open while logged in.
 * - Auth is sent as the first message (token never appears in the URL).
 * - On every (re)connect we refetch tickets, which recovers anything missed while offline.
 * - Exponential backoff reconnect, plus a ping to keep proxies from closing the socket.
 */
export function useLiveEvents() {
  const token = useStore((s) => s.token);

  useEffect(() => {
    if (!token) return;
    const s = useStore.getState;
    let ws: WebSocket | null = null;
    let retry = 0;
    let stopped = false;
    let pingTimer: number | undefined;
    let retryTimer: number | undefined;

    const connect = () => {
      s().setLive("connecting");
      const proto = location.protocol === "https:" ? "wss" : "ws";
      ws = new WebSocket(`${proto}://${location.host}/ws`);
      ws.onopen = () => ws?.send(JSON.stringify({ type: "auth", token }));

      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type === "auth.ok") {
          retry = 0;
          s().setLive("open");
          api.tickets().then(s().setTickets).catch(() => {});
          s().bump();
          pingTimer = window.setInterval(() => ws?.send("ping"), 25_000);
          return;
        }
        if (msg.type === "pong") return;
        if (msg.type.startsWith("ticket.")) s().upsertTicket(msg.payload);
        if (msg.type === "comment.created") s().addComment(msg.payload.ticket_id, msg.payload.comment);
        s().bump();
      };

      ws.onclose = () => {
        window.clearInterval(pingTimer);
        s().setLive("closed");
        if (!stopped) retryTimer = window.setTimeout(connect, Math.min(1000 * 2 ** retry++, 15_000));
      };
    };

    connect();
    return () => {
      stopped = true;
      window.clearInterval(pingTimer);
      window.clearTimeout(retryTimer);
      ws?.close();
    };
  }, [token]);
}

import WebSocket from "ws";

type ClientSet = Set<WebSocket>;

class WSManager {
  private clients = new Map<string, ClientSet>();

  bind(orderId: string, socket: WebSocket) {
    if (!this.clients.has(orderId)) this.clients.set(orderId, new Set());
    const set = this.clients.get(orderId)!;
    set.add(socket);

    socket.on("close", () => {
      set.delete(socket);
      if (set.size === 0) this.clients.delete(orderId);
    });
  }

  emit(orderId: string, payload: any) {
    const clients = this.clients.get(orderId);
    if (!clients) return;
    const msg = JSON.stringify(payload);
    for (const ws of Array.from(clients)) {
      if (ws.readyState === ws.OPEN) ws.send(msg);
    }
  }
}

export default new WSManager();

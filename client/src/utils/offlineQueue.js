export class OfflineQueue {
  constructor() { this.queue = []; }
  enqueue(type, data) { this.queue.push({ type, data, timestamp: Date.now() }); }
  dequeueAll() { const items = [...this.queue]; this.queue = []; return items; }
  get length() { return this.queue.length; }
  clear() { this.queue = []; }
}

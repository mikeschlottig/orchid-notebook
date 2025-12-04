import { DurableObject } from 'cloudflare:workers';
import type { SessionInfo } from './types';
import type { Env } from './core-utils';
interface NotebookState {
  notes: Record<string, any>;
  folders: Record<string, any>;
  prompts: Record<string, any>;
  activeNoteId: string | null;
  updatedAt: number;
}
export class AppController extends DurableObject<Env> {
  private sessions = new Map<string, SessionInfo>();
  private notebooks = new Map<string, Map<string, NotebookState>>();
  private loaded = false;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }
  private async ensureLoaded(): Promise<void> {
    if (!this.loaded) {
      const storedSessions = await this.ctx.storage.get<Record<string, SessionInfo>>('sessions') || {};
      this.sessions = new Map(Object.entries(storedSessions));
      const storedNotebooks = await this.ctx.storage.get<Record<string, Record<string, NotebookState>>>('notebooks') || {};
      this.notebooks = new Map();
      for (const [sessionId, userNotebooks] of Object.entries(storedNotebooks)) {
        this.notebooks.set(sessionId, new Map(Object.entries(userNotebooks)));
      }
      this.loaded = true;
    }
  }
  private async persist(): Promise<void> {
    await this.ctx.storage.put('sessions', Object.fromEntries(this.sessions));
    const notebooksToStore: Record<string, Record<string, NotebookState>> = {};
    for (const [sessionId, userNotebooks] of this.notebooks.entries()) {
      notebooksToStore[sessionId] = Object.fromEntries(userNotebooks);
    }
    await this.ctx.storage.put('notebooks', notebooksToStore);
  }
  async addSession(sessionId: string, title?: string): Promise<void> {
    await this.ensureLoaded();
    const now = Date.now();
    this.sessions.set(sessionId, { id: sessionId, title: title || `Chat ${new Date(now).toLocaleDateString()}`, createdAt: now, lastActive: now });
    await this.persist();
  }
  async removeSession(sessionId: string): Promise<boolean> {
    await this.ensureLoaded();
    const deleted = this.sessions.delete(sessionId);
    this.notebooks.delete(sessionId);
    if (deleted) await this.persist();
    return deleted;
  }
  async listSessions(): Promise<SessionInfo[]> {
    await this.ensureLoaded();
    return Array.from(this.sessions.values()).sort((a, b) => b.lastActive - a.lastActive);
  }
  async saveNotebook(sessionId: string, notebookId: string, state: Omit<NotebookState, 'updatedAt'>): Promise<void> {
    await this.ensureLoaded();
    if (!this.notebooks.has(sessionId)) {
      this.notebooks.set(sessionId, new Map());
    }
    const userNotebooks = this.notebooks.get(sessionId)!;
    userNotebooks.set(notebookId, { ...state, updatedAt: Date.now() });
    await this.persist();
  }
  async loadNotebook(sessionId: string, notebookId: string): Promise<NotebookState | null> {
    await this.ensureLoaded();
    const userNotebooks = this.notebooks.get(sessionId);
    return userNotebooks?.get(notebookId) || null;
  }
  async listNotebooks(sessionId: string): Promise<string[]> {
    await this.ensureLoaded();
    const userNotebooks = this.notebooks.get(sessionId);
    return userNotebooks ? Array.from(userNotebooks.keys()).sort() : [];
  }
  async importNotebook(sessionId: string, notebookId: string, data: NotebookState): Promise<void> {
    await this.saveNotebook(sessionId, notebookId, data);
  }
}
import { Hono } from "hono";
import { getAgentByName } from 'agents';
import { ChatAgent } from './agent';
import { API_RESPONSES } from './config';
import { Env, getAppController, registerSession, unregisterSession } from "./core-utils";
/**
 * DO NOT MODIFY THIS FUNCTION. Only for your reference.
 */
export function coreRoutes(app: Hono<{ Bindings: Env }>) {
    // Use this API for conversations. **DO NOT MODIFY**
    app.all('/api/chat/:sessionId/*', async (c) => {
        try {
        const sessionId = c.req.param('sessionId');
        const agent = await getAgentByName<Env, ChatAgent>(c.env.CHAT_AGENT, sessionId); // Get existing agent or create a new one if it doesn't exist, with sessionId as the name
        const url = new URL(c.req.url);
        url.pathname = url.pathname.replace(`/api/chat/${sessionId}`, '');
        return agent.fetch(new Request(url.toString(), {
            method: c.req.method,
            headers: c.req.header(),
            body: c.req.method === 'GET' || c.req.method === 'DELETE' ? undefined : c.req.raw.body
        }));
        } catch (error) {
        console.error('Agent routing error:', error);
        return c.json({
            success: false,
            error: API_RESPONSES.AGENT_ROUTING_FAILED
        }, { status: 500 });
        }
    });
}
export function userRoutes(app: Hono<{ Bindings: Env }>) {
    // Session Management Routes
    app.get('/api/sessions', async (c) => {
        try {
            const controller = getAppController(c.env);
            const sessions = await controller.listSessions();
            return c.json({ success: true, data: sessions });
        } catch (error) {
            console.error('Failed to list sessions:', error);
            return c.json({ success: false, error: 'Failed to retrieve sessions' }, { status: 500 });
        }
    });
    app.post('/api/sessions', async (c) => {
        try {
            const body = await c.req.json().catch(() => ({}));
            const { title, sessionId: providedSessionId, firstMessage } = body;
            const sessionId = providedSessionId || crypto.randomUUID();
            let sessionTitle = title || `Chat ${new Date().toLocaleString()}`;
            await registerSession(c.env, sessionId, sessionTitle);
            return c.json({ success: true, data: { sessionId, title: sessionTitle } });
        } catch (error) {
            console.error('Failed to create session:', error);
            return c.json({ success: false, error: 'Failed to create session' }, { status: 500 });
        }
    });
    app.delete('/api/sessions/:sessionId', async (c) => {
        try {
            const sessionId = c.req.param('sessionId');
            const deleted = await unregisterSession(c.env, sessionId);
            if (!deleted) return c.json({ success: false, error: 'Session not found' }, { status: 404 });
            return c.json({ success: true, data: { deleted: true } });
        } catch (error) {
            console.error('Failed to delete session:', error);
            return c.json({ success: false, error: 'Failed to delete session' }, { status: 500 });
        }
    });
    // Notebook Persistence Routes
    app.post('/api/notebook/save', async (c) => {
        try {
            const { sessionId, notebookId, state } = await c.req.json();
            if (!sessionId || !notebookId || !state) {
                return c.json({ success: false, error: 'Missing required fields' }, { status: 400 });
            }
            const controller = getAppController(c.env);
            await controller.saveNotebook(sessionId, notebookId, state);
            return c.json({ success: true, data: { syncedAt: new Date().toISOString() } });
        } catch (error) {
            console.error('Failed to save notebook:', error);
            return c.json({ success: false, error: 'Failed to save notebook' }, { status: 500 });
        }
    });
    app.get('/api/notebook/load/:sessionId/:notebookId', async (c) => {
        try {
            const { sessionId, notebookId } = c.req.param();
            const controller = getAppController(c.env);
            const state = await controller.loadNotebook(sessionId, notebookId);
            return c.json({ success: true, data: state });
        } catch (error) {
            console.error('Failed to load notebook:', error);
            return c.json({ success: false, error: 'Failed to load notebook' }, { status: 500 });
        }
    });
    app.get('/api/notebook/list/:sessionId', async (c) => {
        try {
            const { sessionId } = c.req.param();
            const controller = getAppController(c.env);
            const notebooks = await controller.listNotebooks(sessionId);
            return c.json({ success: true, data: notebooks });
        } catch (error) {
            console.error('Failed to list notebooks:', error);
            return c.json({ success: false, error: 'Failed to list notebooks' }, { status: 500 });
        }
    });
    app.delete('/api/notebook/:sessionId/:notebookId', async (c) => {
        try {
            const { sessionId, notebookId } = c.req.param();
            const controller = getAppController(c.env);
            const deleted = await controller.deleteNotebook(sessionId, notebookId);
            if (!deleted) return c.json({ success: false, error: 'Notebook not found' }, { status: 404 });
            return c.json({ success: true, data: { deleted: true } });
        } catch (error) {
            console.error('Failed to delete notebook:', error);
            return c.json({ success: false, error: 'Failed to delete notebook' }, { status: 500 });
        }
    });
    app.post('/api/notebook/import', async (c) => {
        try {
            const { sessionId, notebookId, data } = await c.req.json();
            if (!sessionId || !notebookId || !data) {
                return c.json({ success: false, error: 'Missing required fields' }, { status: 400 });
            }
            const controller = getAppController(c.env);
            await controller.importNotebook(sessionId, notebookId, data);
            return c.json({ success: true });
        } catch (error) {
            console.error('Failed to import notebook:', error);
            return c.json({ success: false, error: 'Failed to import notebook' }, { status: 500 });
        }
    });
}
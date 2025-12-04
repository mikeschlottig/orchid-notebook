import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { Note, ExportOptions } from '@/types/notebook';
import { v4 as uuidv4 } from 'uuid';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import lunr from 'lunr';
const STORAGE_KEY = 'orchid:notebooks:v1';
const SESSION_ID_KEY = 'orchid:session:id';
const getSessionId = () => {
  let sessionId = localStorage.getItem(SESSION_ID_KEY);
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem(SESSION_ID_KEY, sessionId);
  }
  return sessionId;
};
const sampleNotes: Note[] = [
  { id: 'welcome-note', title: 'Welcome to Orchid Notebook', content: `# Welcome to Orchid Notebook! 🌸\nThis is a demo note to get you started. Orchid is a lightweight, markdown-based notebook designed for LLM enthusiasts.\n**Features:**\n*   **Markdown Editor**: Write in markdown with a live preview.\n*   **AI Assistant**: A context-aware AI assistant lives in the right panel.\n*   **Linkable Notes**: Create wiki-style links between your notes using \`[[Note Title]]\`. Try linking to [[Agents.md]].\n*   **Cloud Sync**: Everything is saved to the cloud, and accessible across devices.\n*   **Import/Export**: Easily import and export your notes.\nTry creating a new note, or ask the AI assistant for help! #welcome #getting-started`, createdAt: Date.now(), updatedAt: Date.now() + 5000, tags: ['welcome', 'getting-started'], isFavorite: true, folderId: null },
  { id: 'agents-md-note', title: 'Agents.md', content: `# Agents\nThis is a special note for defining your AI agents. #ai #agents`, createdAt: Date.now(), updatedAt: Date.now() + 4000, tags: ['ai', 'agents'], isFavorite: false, folderId: null },
  { id: 'claude-skills-note', title: 'Claude-Skills', content: `# Claude Skills\nDocument specific skills or prompts for interacting with Claude models here. #ai #claude #prompts`, createdAt: Date.now(), updatedAt: Date.now() + 3000, tags: ['ai', 'claude', 'prompts'], isFavorite: false, folderId: null },
];
const samplePrompts: Note[] = [
    { id: 'prompt-1', title: 'Summarize Text', content: 'Summarize the following text in three bullet points, focusing on the key outcomes:\n\n[TEXT]', createdAt: Date.now(), updatedAt: Date.now(), tags: ['summarization'], isFavorite: true, folderId: null },
];
type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';
export interface SearchResult {
  note: Note;
  score: number;
}
interface NotebookState {
  notes: Record<string, Note>;
  prompts: Record<string, Note>;
  noteOrder: string[];
  activeNoteId: string | null;
  isLoaded: boolean;
  searchTerm: string;
  syncStatus: SyncStatus;
  lastSynced: number | null;
  currentNotebookId: string;
  notebooks: string[];
  searchIndex: lunr.Index | null;
  searchResults: SearchResult[];
  actions: {
    initialize: () => Promise<void>;
    rebuildIndex: () => void;
    search: (query: string) => void;
    setActiveNoteId: (id: string | null) => void;
    createNote: (title: string, content?: string) => Note;
    updateNote: (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => void;
    deleteNote: (id: string) => void;
    toggleFavorite: (id: string) => void;
    reorderNotes: (newOrder: string[]) => void;
    addPrompt: (title: string, content: string) => Note;
    updatePrompt: (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => void;
    deletePrompt: (id: string) => void;
    importFiles: (files: File[]) => Promise<void>;
    importFromGitHub: (repo: string) => Promise<void>;
    exportNote: (id: string, options: Pick<ExportOptions, 'includeFrontmatter'>) => void;
    exportVault: (options: ExportOptions) => void;
    computeBacklinks: (content: string) => string[];
    setSearchTerm: (query: string) => void;
    syncToServer: () => Promise<void>;
    loadFromServer: (notebookId: string) => Promise<void>;
    switchNotebook: (notebookId: string) => Promise<void>;
    reset: () => void;
  };
}
let syncTimeout: NodeJS.Timeout;
const useNotebookStore = create<NotebookState>()(
  immer((set, get) => ({
    notes: {},
    prompts: {},
    noteOrder: [],
    activeNoteId: null,
    isLoaded: false,
    searchTerm: '',
    syncStatus: 'idle',
    lastSynced: null,
    currentNotebookId: 'default',
    notebooks: ['default'],
    searchIndex: null,
    searchResults: [],
    actions: {
      initialize: async () => {
        await get().actions.loadFromServer(get().currentNotebookId);
        if (!get().isLoaded) { // Fallback to local if server fails or is empty
          try {
            const storedState = localStorage.getItem(STORAGE_KEY);
            if (storedState) {
              const parsed = JSON.parse(storedState);
              set({ ...parsed, isLoaded: true });
            } else {
              const notesMap = sampleNotes.reduce((acc, note) => { acc[note.id] = note; return acc; }, {} as Record<string, Note>);
              const promptsMap = samplePrompts.reduce((acc, prompt) => { acc[prompt.id] = prompt; return acc; }, {} as Record<string, Note>);
              set({ notes: notesMap, prompts: promptsMap, noteOrder: sampleNotes.map(n => n.id), activeNoteId: 'welcome-note', isLoaded: true });
              get().actions.syncToServer();
            }
          } catch (error) {
            console.error("Failed to initialize from localStorage:", error);
          }
        }
        get().actions.rebuildIndex();
      },
      rebuildIndex: () => {
        const { notes, prompts } = get();
        const allItems = { ...notes, ...prompts };
        if (Object.keys(allItems).length === 0) {
            set({ searchIndex: null });
            return;
        }
        try {
            const idx = lunr(function () {
                this.ref('id');
                this.field('title', { boost: 10 });
                this.field('content');
                this.field('tags', { boost: 5 });
                this.field('backlinks');
                this.metadataWhitelist = ['position'];
                Object.values(allItems).forEach(item => {
                    const backlinks = get().actions.computeBacklinks(item.content).join(' ');
                    this.add({
                        id: item.id,
                        title: item.title,
                        content: item.content,
                        tags: item.tags.join(' '),
                        backlinks: backlinks,
                    });
                });
            });
            set({ searchIndex: idx });
        } catch (error) {
            console.error("Failed to build search index:", error);
            set({ searchIndex: null });
        }
      },
      search: (query) => {
        const { searchIndex, notes, prompts } = get();
        const allItems = { ...notes, ...prompts };
        if (!query.trim() || !searchIndex) {
            set({ searchResults: [] });
            return;
        }
        try {
            const results = searchIndex.search(`${query}* ${query}~1`); // Fuzzy and wildcard search
            const scoredNotes = results
                .map(r => ({ note: allItems[r.ref], score: r.score }))
                .filter(item => item.note); // Ensure note exists
            set({ searchResults: scoredNotes });
        } catch (error) {
            console.error("Search failed:", error);
            // Fallback to simple substring search
            const fallbackResults = Object.values(allItems)
                .filter(note =>
                    note.title.toLowerCase().includes(query.toLowerCase()) ||
                    note.content.toLowerCase().includes(query.toLowerCase())
                )
                .map(note => ({ note, score: 0.1 }));
            set({ searchResults: fallbackResults });
        }
      },
      setActiveNoteId: (id) => {
        set({ activeNoteId: id, searchTerm: '' }); // Clear search on selection
      },
      createNote: (title, content = '') => {
        const newNote: Note = { id: uuidv4(), title, content, createdAt: Date.now(), updatedAt: Date.now(), tags: [], isFavorite: false, folderId: null };
        set(state => {
          state.notes[newNote.id] = newNote;
          state.noteOrder.unshift(newNote.id);
          state.activeNoteId = newNote.id;
        });
        get().actions.syncToServer();
        get().actions.rebuildIndex();
        return newNote;
      },
      updateNote: (id, updates) => {
        set(state => {
          const note = state.notes[id];
          if (note) {
            Object.assign(note, { ...updates, updatedAt: Date.now() });
          }
        });
        get().actions.syncToServer();
        get().actions.rebuildIndex();
      },
      deleteNote: (id) => {
        set(state => {
          delete state.notes[id];
          state.noteOrder = state.noteOrder.filter(noteId => noteId !== id);
          if (state.activeNoteId === id) {
            state.activeNoteId = state.noteOrder.length > 0 ? state.noteOrder[0] : null;
          }
        });
        get().actions.syncToServer();
        get().actions.rebuildIndex();
      },
      toggleFavorite: (id) => {
        set(state => {
          const note = state.notes[id];
          if (note) note.isFavorite = !note.isFavorite;
        });
        get().actions.syncToServer();
      },
      reorderNotes: (newOrder) => {
        set({ noteOrder: newOrder });
        get().actions.syncToServer();
      },
      addPrompt: (title, content) => {
        const newPrompt: Note = { id: `prompt-${uuidv4()}`, title, content, createdAt: Date.now(), updatedAt: Date.now(), tags: [], isFavorite: false, folderId: null };
        set(state => { state.prompts[newPrompt.id] = newPrompt; });
        get().actions.syncToServer();
        get().actions.rebuildIndex();
        return newPrompt;
      },
      updatePrompt: (id, updates) => {
        set(state => {
          const prompt = state.prompts[id];
          if (prompt) Object.assign(prompt, { ...updates, updatedAt: Date.now() });
        });
        get().actions.syncToServer();
        get().actions.rebuildIndex();
      },
      deletePrompt: (id) => {
        set(state => { delete state.prompts[id]; });
        get().actions.syncToServer();
        get().actions.rebuildIndex();
      },
      importFiles: async (files) => {
        for (const file of files) {
          if (file.name.endsWith('.md')) {
            const content = await file.text();
            const title = file.name.replace(/\.md$/, '');
            get().actions.createNote(title, content);
          }
        }
        get().actions.syncToServer();
        get().actions.rebuildIndex();
      },
      importFromGitHub: async (repo) => {
        set({ syncStatus: 'syncing' });
        try {
          const response = await fetch(`https://api.github.com/repos/${repo}/contents`);
          if (!response.ok) throw new Error(`GitHub API error: ${response.statusText}`);
          const files = await response.json();
          for (const file of files) {
            if (file.type === 'file' && file.name.endsWith('.md')) {
              const contentResponse = await fetch(file.download_url);
              const content = await contentResponse.text();
              get().actions.createNote(file.name.replace('.md', ''), content);
            }
          }
          set({ syncStatus: 'synced' });
        } catch (error) {
          console.error("GitHub import failed:", error);
          set({ syncStatus: 'error' });
        } finally {
            get().actions.rebuildIndex();
        }
      },
      exportNote: (id, options) => {
        const note = get().notes[id];
        if (!note) return;
        let content = note.content;
        if (options.includeFrontmatter) {
            content = `---
title: ${note.title}
tags: [${note.tags.join(', ')}]
createdAt: ${new Date(note.createdAt).toISOString()}
updatedAt: ${new Date(note.updatedAt).toISOString()}
---
${content}`;
        }
        const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
        saveAs(blob, `${note.title}.md`);
      },
      exportVault: (options) => {
        const state = get();
        const data = { notes: state.notes, prompts: state.prompts, noteOrder: state.noteOrder };
        if (options.format === 'json') {
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
            saveAs(blob, 'Orchid-Notebook-Export.json');
            return;
        }
        const zip = new JSZip();
        Object.values(state.notes).forEach(note => {
            zip.file(`${note.title}.md`, note.content);
        });
        zip.generateAsync({ type: 'blob' }).then(content => {
            saveAs(content, 'Orchid-Notebook-Export.zip');
        });
      },
      computeBacklinks: (content) => {
        const linkRegex = /\[\[(.*?)\]\]/g;
        const links = [];
        let match;
        while ((match = linkRegex.exec(content)) !== null) { links.push(match[1]); }
        return links;
      },
      setSearchTerm: (query) => {
        set({ searchTerm: query });
        get().actions.search(query);
      },
      syncToServer: async () => {
        clearTimeout(syncTimeout);
        syncTimeout = setTimeout(async () => {
          set({ syncStatus: 'syncing' });
          try {
            const { notes, prompts, noteOrder, activeNoteId, currentNotebookId } = get();
            const stateToSave = { notes, prompts, noteOrder, activeNoteId };
            const sessionId = getSessionId();
            const response = await fetch('/api/notebook/save', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sessionId, notebookId: currentNotebookId, state: stateToSave }),
            });
            if (!response.ok) throw new Error('Failed to sync');
            set({ syncStatus: 'synced', lastSynced: Date.now() });
            localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
            get().actions.rebuildIndex();
          } catch (error) {
            console.error("Sync failed:", error);
            set({ syncStatus: 'error' });
          }
        }, 1000);
      },
      loadFromServer: async (notebookId) => {
        set({ syncStatus: 'syncing' });
        try {
          const sessionId = getSessionId();
          const response = await fetch(`/api/notebook/load/${sessionId}/${notebookId}`);
          if (!response.ok) throw new Error('Failed to load');
          const { data } = await response.json();
          if (data && data.notes && Object.keys(data.notes).length > 0) {
            set({ ...data, isLoaded: true, syncStatus: 'synced', lastSynced: Date.now() });
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
          } else {
             set({ isLoaded: false, syncStatus: 'idle' }); // Mark as not loaded from server
          }
        } catch (error) {
          console.error("Load from server failed:", error);
          set({ syncStatus: 'error', isLoaded: false });
        } finally {
            get().actions.rebuildIndex();
        }
      },
      switchNotebook: async (notebookId) => {
        set({ currentNotebookId: notebookId, isLoaded: false, notes: {}, prompts: {}, noteOrder: [], activeNoteId: null });
        await get().actions.loadFromServer(notebookId);
      },
      reset: () => {
        localStorage.removeItem(STORAGE_KEY);
        set({ notes: {}, prompts: {}, noteOrder: [], activeNoteId: null, isLoaded: false, searchIndex: null, searchResults: [] });
        get().actions.initialize();
      }
    },
  }))
);
export const useNotebookActions = () => useNotebookStore((state) => state.actions);
export const useNotes = () => {
    const notes = useNotebookStore((state) => state.notes);
    const noteOrder = useNotebookStore((state) => state.noteOrder);
    return noteOrder.map(id => notes[id]).filter(Boolean);
};
export const usePrompts = () => useNotebookStore((state) => Object.values(state.prompts).sort((a, b) => b.updatedAt - a.updatedAt));
export const useFavoriteNotes = () => useNotebookStore((state) => Object.values(state.notes).filter(n => n.isFavorite).sort((a, b) => b.updatedAt - a.updatedAt));
export const useActiveNoteId = () => useNotebookStore((state) => state.activeNoteId);
export const useIsLoaded = () => useNotebookStore((state) => state.isLoaded);
export const useSyncStatus = () => useNotebookStore((state) => ({ status: state.syncStatus, lastSynced: state.lastSynced }));
export const useActiveNote = () => {
    const notes = useNotebookStore((state) => state.notes);
    const activeNoteId = useNotebookStore((state) => state.activeNoteId);
    return activeNoteId ? notes[activeNoteId] : null;
};
export const useSearchResults = () => useNotebookStore((state) => state.searchResults);
export const useSearchTerm = () => useNotebookStore((state) => state.searchTerm);
useNotebookStore.getState().actions.initialize();
export default useNotebookStore;
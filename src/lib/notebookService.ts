import { useMemo } from 'react';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { Note, Folder, VFSNode, ExportOptions } from '@/types/notebook';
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
  { id: 'welcome-note', title: 'Welcome to Orchid Notebook', content: `# Welcome to Orchid Notebook! 🌸\nThis is a demo note to get you started. Orchid is a lightweight, markdown-based notebook designed for LLM enthusiasts.\n**Features:**\n*   **Markdown Editor**: Write in markdown with a live preview.\n*   **AI Assistant**: A context-aware AI assistant lives in the right panel.\n*   **Linkable Notes**: Create wiki-style links between your notes using \`[[Note Title]]\`. Try linking to [[Agents.md]].\n*   **Folder Support**: Organize your notes in a nested folder structure.\n*   **Import/Export**: Easily import and export your notes.\nTry creating a new note, or ask the AI assistant for help! #welcome #getting-started`, createdAt: Date.now(), updatedAt: Date.now() + 5000, tags: ['welcome', 'getting-started'], isFavorite: true, folderId: null },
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
  folders: Record<string, Folder>;
  prompts: Record<string, Note>;
  tree: VFSNode[];
  activeNoteId: string | null;
  isLoaded: boolean;
  searchTerm: string;
  syncStatus: SyncStatus;
  lastSynced: number | null;
  searchIndex: lunr.Index | null;
  searchResults: SearchResult[];
  actions: {
    initialize: () => Promise<void>;
    rebuildIndex: () => void;
    buildTree: () => void;
    search: (query: string) => void;
    setActiveNoteId: (id: string | null) => void;
    createNote: (title: string, content?: string, folderId?: string | null) => Note;
    updateNote: (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => void;
    deleteNote: (id: string) => void;
    createFolder: (name: string, parentId?: string | null) => Folder;
    deleteFolder: (id: string) => void;
    moveNoteToFolder: (noteId: string, folderId: string | null) => void;
    toggleFavorite: (id: string) => void;
    addPrompt: (title: string, content: string) => Note;
    updatePrompt: (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => void;
    deletePrompt: (id: string) => void;
    importFiles: (files: File[]) => Promise<void>;
    exportNote: (id: string, options: Pick<ExportOptions, 'includeFrontmatter'>) => void;
    exportVault: (options: ExportOptions) => void;
    computeBacklinks: (content: string) => string[];
    computeGraph: (noteId: string) => { nodes: any[], links: any[] };
    setSearchTerm: (query: string) => void;
    syncToServer: () => Promise<void>;
    loadFromServer: () => Promise<void>;
    reset: () => void;
  };
}
let syncTimeout: NodeJS.Timeout;
let searchTimeout: NodeJS.Timeout;
const useNotebookStore = create<NotebookState>()(
  immer((set, get) => ({
    notes: {},
    folders: {},
    prompts: {},
    tree: [],
    activeNoteId: null,
    isLoaded: false,
    searchTerm: '',
    syncStatus: 'idle',
    lastSynced: null,
    searchIndex: null,
    searchResults: [],
    actions: {
      initialize: async () => {
        await get().actions.loadFromServer();
        if (!get().isLoaded) {
          try {
            const storedState = localStorage.getItem(STORAGE_KEY);
            if (storedState) {
              const parsed = JSON.parse(storedState);
              set({ ...parsed, isLoaded: true });
            } else {
              const notesMap = sampleNotes.reduce((acc, note) => { acc[note.id] = note; return acc; }, {} as Record<string, Note>);
              const promptsMap = samplePrompts.reduce((acc, prompt) => { acc[prompt.id] = prompt; return acc; }, {} as Record<string, Note>);
              set({ notes: notesMap, prompts: promptsMap, activeNoteId: 'welcome-note', isLoaded: true });
              get().actions.syncToServer();
            }
          } catch (error) {
            console.error("Failed to initialize from localStorage:", error);
          }
        }
        get().actions.buildTree();
        get().actions.rebuildIndex();
      },
      buildTree: () => {
        const { notes, folders } = get();
        const allNodes: Record<string, VFSNode> = {};
        Object.values(folders).forEach(folder => {
            allNodes[folder.id] = { ...folder, type: 'folder', children: [] };
        });
        Object.values(notes).forEach(note => {
            allNodes[note.id] = { ...note, type: 'note' };
        });
        const tree: VFSNode[] = [];
        Object.values(allNodes).forEach(node => {
            const parentId = node.type === 'folder' ? node.parentId : node.folderId;
            if (parentId && allNodes[parentId] && allNodes[parentId].type === 'folder') {
                (allNodes[parentId] as Folder & { children: VFSNode[] }).children.push(node);
            } else {
                tree.push(node);
            }
        });
        const getNodeLabel = (node: VFSNode) => {
            return node.type === 'folder' ? (node as unknown as Folder).name : (node as unknown as Note).title;
        };
        const sortNodes = (nodes: VFSNode[]) => {
            nodes.sort((a, b) => {
                if (a.type === 'folder' && b.type !== 'folder') return -1;
                if (a.type !== 'folder' && b.type === 'folder') return 1;
                return getNodeLabel(a).localeCompare(getNodeLabel(b));
            });
            nodes.forEach(node => {
                if (node.type === 'folder' && node.children) {
                    sortNodes(node.children);
                }
            });
        };
        sortNodes(tree);
        set({ tree });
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
                this.field('path', { boost: 3 });
                this.metadataWhitelist = ['position'];
                Object.values(allItems).forEach(item => {
                    this.add({ id: item.id, title: item.title, content: item.content, tags: item.tags.join(' '), path: item.path || '' });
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
            const results = searchIndex.search(`${query}* ${query}~1`);
            const scoredNotes = results
                .map(r => ({ note: allItems[r.ref], score: r.score }))
                .filter(item => item.note);
            set({ searchResults: scoredNotes });
        } catch (error) {
            console.error("Search failed:", error);
            const fallbackResults = Object.values(allItems)
                .filter(note => note.title.toLowerCase().includes(query.toLowerCase()) || note.content.toLowerCase().includes(query.toLowerCase()))
                .map(note => ({ note, score: 0.1 }));
            set({ searchResults: fallbackResults });
        }
      },
      setActiveNoteId: (id) => set({ activeNoteId: id, searchTerm: '' }),
      createNote: (title, content = '', folderId = null) => {
        const newNote: Note = { id: uuidv4(), title, content, createdAt: Date.now(), updatedAt: Date.now(), tags: [], isFavorite: false, folderId };
        set(state => { state.notes[newNote.id] = newNote; state.activeNoteId = newNote.id; });
        get().actions.buildTree();
        get().actions.syncToServer();
        get().actions.rebuildIndex();
        return newNote;
      },
      updateNote: (id, updates) => {
        set(state => {
          if (state.notes[id]) Object.assign(state.notes[id], { ...updates, updatedAt: Date.now() });
        });
        get().actions.buildTree();
        get().actions.syncToServer();
        get().actions.rebuildIndex();
      },
      deleteNote: (id) => {
        set(state => {
          delete state.notes[id];
          if (state.activeNoteId === id) state.activeNoteId = null;
        });
        get().actions.buildTree();
        get().actions.syncToServer();
        get().actions.rebuildIndex();
      },
      createFolder: (name, parentId = null) => {
        const newFolder: Folder = { id: uuidv4(), name, parentId };
        set(state => { state.folders[newFolder.id] = newFolder; });
        get().actions.buildTree();
        get().actions.syncToServer();
        return newFolder;
      },
      deleteFolder: (id) => {
        set(state => {
            const notesInFolder = Object.values(state.notes).filter(n => n.folderId === id);
            notesInFolder.forEach(n => n.folderId = null);
            delete state.folders[id];
        });
        get().actions.buildTree();
        get().actions.syncToServer();
      },
      moveNoteToFolder: (noteId, folderId) => {
        set(state => {
          if (state.notes[noteId]) state.notes[noteId].folderId = folderId;
        });
        get().actions.buildTree();
        get().actions.syncToServer();
        get().actions.rebuildIndex();
      },
      toggleFavorite: (id) => {
        set(state => { if (state.notes[id]) state.notes[id].isFavorite = !state.notes[id].isFavorite; });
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
        set(state => { if (state.prompts[id]) Object.assign(state.prompts[id], { ...updates, updatedAt: Date.now() }); });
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
      },
      exportNote: (id, options) => {
        const note = get().notes[id];
        if (!note) return;
        let content = note.content;
        if (options.includeFrontmatter) {
            content = `---\ntitle: ${note.title}\ntags: [${note.tags.join(', ')}]\n---\n${content}`;
        }
        saveAs(new Blob([content], { type: 'text/markdown;charset=utf-8' }), `${note.title}.md`);
      },
      exportVault: (options) => {
        const state = get();
        const data = { notes: state.notes, folders: state.folders, prompts: state.prompts };
        if (options.format === 'json') {
            saveAs(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' }), 'Orchid-Export.json');
            return;
        }
        const zip = new JSZip();
        Object.values(state.notes).forEach(note => zip.file(`${note.title}.md`, note.content));
        zip.generateAsync({ type: 'blob' }).then(content => saveAs(content, 'Orchid-Export.zip'));
      },
      computeBacklinks: (content) => {
        const linkRegex = /\[\[(.*?)\]\]/g;
        let match;
        const links = new Set<string>();
        while ((match = linkRegex.exec(content)) !== null) { links.add(match[1]); }
        return Array.from(links);
      },
      computeGraph: (noteId) => {
        const { notes } = get();
        const activeNote = notes[noteId];
        if (!activeNote) return { nodes: [], links: [] };
        const nodesMap = new Map();
        const addNode = (note) => {
            if (!nodesMap.has(note.id)) {
                nodesMap.set(note.id, { id: note.id, title: note.title });
            }
        };
        addNode(activeNote);
        const links = [];
        const outgoingLinks = get().actions.computeBacklinks(activeNote.content);
        outgoingLinks.forEach(title => {
            const targetNote = Object.values(notes).find(n => n.title === title);
            if (targetNote) {
                addNode(targetNote);
                links.push({ source: activeNote.id, target: targetNote.id });
            }
        });
        Object.values(notes).forEach(note => {
            if (note.id !== activeNote.id) {
                const noteLinks = get().actions.computeBacklinks(note.content);
                if (noteLinks.includes(activeNote.title)) {
                    addNode(note);
                    links.push({ source: note.id, target: activeNote.id });
                }
            }
        });
        return { nodes: Array.from(nodesMap.values()), links };
      },
      setSearchTerm: (query) => {
        set({ searchTerm: query });
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          get().actions.search(query);
        }, 250);
      },
      syncToServer: async () => {
        clearTimeout(syncTimeout);
        syncTimeout = setTimeout(async () => {
          set({ syncStatus: 'syncing' });
          try {
            const { notes, folders, prompts, activeNoteId } = get();
            const stateToSave = { notes, folders, prompts, activeNoteId };
            const response = await fetch('/api/notebook/save', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sessionId: getSessionId(), notebookId: 'default', state: stateToSave }),
            });
            if (!response.ok) throw new Error('Failed to sync');
            set({ syncStatus: 'synced', lastSynced: Date.now() });
            localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
          } catch (error) {
            console.error("Sync failed:", error);
            set({ syncStatus: 'error' });
          }
        }, 1000);
      },
      loadFromServer: async () => {
        set({ syncStatus: 'syncing' });
        try {
          const response = await fetch(`/api/notebook/load/${getSessionId()}/default`);
          if (!response.ok) throw new Error('Failed to load');
          const { data } = await response.json();
          if (data && data.notes) {
            set({ ...data, isLoaded: true, syncStatus: 'synced', lastSynced: Date.now() });
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
          } else {
             set({ isLoaded: false, syncStatus: 'idle' });
          }
        } catch (error) {
          console.error("Load from server failed:", error);
          set({ syncStatus: 'error', isLoaded: false });
        }
      },
      reset: () => {
        localStorage.removeItem(STORAGE_KEY);
        set({ notes: {}, folders: {}, prompts: {}, tree: [], activeNoteId: null, isLoaded: false, searchIndex: null, searchResults: [] });
        get().actions.initialize();
      }
    },
  }))
);
export const useNotebookActions = () => useNotebookStore((state) => state.actions);
export const useNotes = () => {
  const notesMap = useNotebookStore((state) => state.notes);
  return useMemo(() => Object.values(notesMap), [notesMap]);
};
export const useTree = () => useNotebookStore((state) => state.tree);
export const usePrompts = () => {
  const promptsMap = useNotebookStore((state) => state.prompts);
  return useMemo(() => Object.values(promptsMap).sort((a, b) => b.updatedAt - a.updatedAt), [promptsMap]);
};
export const useFavoriteNotes = () => {
  const notesMap = useNotebookStore((state) => state.notes);
  return useMemo(() => Object.values(notesMap).filter(n => n.isFavorite).sort((a, b) => b.updatedAt - a.updatedAt), [notesMap]);
};
export const useActiveNoteId = () => useNotebookStore((state) => state.activeNoteId);
export const useIsLoaded = () => useNotebookStore((state) => state.isLoaded);
export const useSyncStatus = () => {
  const status = useNotebookStore((state) => state.syncStatus);
  const lastSynced = useNotebookStore((state) => state.lastSynced);
  return useMemo(() => ({ status, lastSynced }), [status, lastSynced]);
};
export const useActiveNote = () => {
    const notes = useNotebookStore((state) => state.notes);
    const activeNoteId = useNotebookStore((state) => state.activeNoteId);
    return useMemo(() => activeNoteId ? notes[activeNoteId] : null, [notes, activeNoteId]);
};
export const useSearchResults = () => useNotebookStore((state) => state.searchResults);
export const useSearchTerm = () => useNotebookStore((state) => state.searchTerm);
useNotebookStore.getState().actions.initialize();
export default useNotebookStore;
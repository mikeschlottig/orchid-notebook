import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { Note, ExportOptions } from '@/types/notebook';
import { v4 as uuidv4 } from 'uuid';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
const STORAGE_KEY = 'orchid:notebooks:v1';
const sampleNotes: Note[] = [
  {
    id: 'welcome-note',
    title: 'Welcome to Orchid Notebook',
    content: `# Welcome to Orchid Notebook! 🌸
This is a demo note to get you started. Orchid is a lightweight, markdown-based notebook designed for LLM enthusiasts.
**Features:**
*   **Markdown Editor**: Write in markdown with a live preview.
*   **AI Assistant**: A context-aware AI assistant lives in the right panel.
*   **Linkable Notes**: Create wiki-style links between your notes using \`[[Note Title]]\`. Try linking to [[Agents.md]].
*   **Local Storage**: Everything is saved directly in your browser.
*   **Import/Export**: Easily import and export your notes.
Try creating a new note, or ask the AI assistant for help! #welcome #getting-started
`,
    createdAt: Date.now(),
    updatedAt: Date.now() + 5000,
    tags: ['welcome', 'getting-started'],
    isFavorite: true,
    folderId: null,
  },
  { id: 'agents-md-note', title: 'Agents.md', content: `# Agents\nThis is a special note for defining your AI agents. #ai #agents`, createdAt: Date.now(), updatedAt: Date.now() + 4000, tags: ['ai', 'agents'], isFavorite: false, folderId: null },
  { id: 'claude-skills-note', title: 'Claude-Skills', content: `# Claude Skills\nDocument specific skills or prompts for interacting with Claude models here. #ai #claude #prompts`, createdAt: Date.now(), updatedAt: Date.now() + 3000, tags: ['ai', 'claude', 'prompts'], isFavorite: false, folderId: null },
  { id: 'prompt-library-note', title: 'Prompt-Library', content: `# Prompt Library\nA collection of useful prompts for various tasks. #prompts #library`, createdAt: Date.now(), updatedAt: Date.now() + 2000, tags: ['prompts', 'library'], isFavorite: true, folderId: null },
  { id: 'favorite-links-note', title: 'Favorite-Links', content: `# Favorite Links\nA curated list of resources. #links #resources`, createdAt: Date.now(), updatedAt: Date.now() + 1000, tags: ['links', 'resources'], isFavorite: false, folderId: null },
];
const samplePrompts: Note[] = [
    { id: 'prompt-1', title: 'Summarize Text', content: 'Summarize the following text in three bullet points, focusing on the key outcomes:\n\n[TEXT]', createdAt: Date.now(), updatedAt: Date.now(), tags: ['summarization'], isFavorite: true, folderId: null },
    { id: 'prompt-2', title: 'TypeScript Function', content: 'Write a TypeScript function that takes an array of numbers and returns the sum. Include JSDoc comments.', createdAt: Date.now(), updatedAt: Date.now(), tags: ['code-gen', 'typescript'], isFavorite: false, folderId: null },
    { id: 'prompt-3', title: 'Explain Like I\'m 5', content: 'Explain the following concept to me as if I were five years old:\n\n[CONCEPT]', createdAt: Date.now(), updatedAt: Date.now(), tags: ['explanation'], isFavorite: false, folderId: null },
];
interface NotebookState {
  notes: Record<string, Note>;
  prompts: Record<string, Note>;
  noteOrder: string[];
  activeNoteId: string | null;
  isLoaded: boolean;
  isSaving: boolean;
  searchTerm: string;
  actions: {
    initialize: () => void;
    setActiveNoteId: (id: string | null) => void;
    createNote: (title: string, content?: string) => Note;
    updateNote: (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => void;
    deleteNote: (id: string) => void;
    toggleFavorite: (id: string) => void;
    reorderNotes: (newOrder: string[]) => void;
    getNote: (id: string) => Note | undefined;
    getNotes: () => Note[];
    getFavoriteNotes: () => Note[];
    addPrompt: (title: string, content: string) => Note;
    updatePrompt: (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => void;
    deletePrompt: (id: string) => void;
    getPrompts: () => Note[];
    importFiles: (files: File[]) => Promise<void>;
    exportNote: (id: string, options: Pick<ExportOptions, 'includeFrontmatter'>) => void;
    exportVault: (options: ExportOptions) => void;
    computeBacklinks: (content: string) => { links: string[], tags: string[] };
    searchNotes: (query: string) => void;
    persist: () => void;
    reset: () => void;
  };
}
const useNotebookStore = create<NotebookState>()(
  immer((set, get) => ({
    notes: {},
    prompts: {},
    noteOrder: [],
    activeNoteId: null,
    isLoaded: false,
    isSaving: false,
    searchTerm: '',
    actions: {
      initialize: () => {
        try {
          const storedState = localStorage.getItem(STORAGE_KEY);
          if (storedState) {
            const parsed = JSON.parse(storedState);
            set({ notes: parsed.notes || {}, prompts: parsed.prompts || {}, noteOrder: parsed.noteOrder || [], activeNoteId: parsed.activeNoteId, isLoaded: true });
          } else {
            const notesMap = sampleNotes.reduce((acc, note) => { acc[note.id] = note; return acc; }, {} as Record<string, Note>);
            const promptsMap = samplePrompts.reduce((acc, prompt) => { acc[prompt.id] = prompt; return acc; }, {} as Record<string, Note>);
            const noteOrder = sampleNotes.map(n => n.id);
            set({ notes: notesMap, prompts: promptsMap, noteOrder, activeNoteId: 'welcome-note', isLoaded: true });
            get().actions.persist();
          }
        } catch (error) {
          console.error("Failed to initialize notebook store:", error);
          const notesMap = sampleNotes.reduce((acc, note) => { acc[note.id] = note; return acc; }, {} as Record<string, Note>);
          const promptsMap = samplePrompts.reduce((acc, prompt) => { acc[prompt.id] = prompt; return acc; }, {} as Record<string, Note>);
          const noteOrder = sampleNotes.map(n => n.id);
          set({ notes: notesMap, prompts: promptsMap, noteOrder, activeNoteId: 'welcome-note', isLoaded: true });
        }
      },
      setActiveNoteId: (id) => {
        set({ activeNoteId: id });
        get().actions.persist();
      },
      createNote: (title, content = '') => {
        const newNote: Note = { id: uuidv4(), title, content, createdAt: Date.now(), updatedAt: Date.now(), tags: [], isFavorite: false, folderId: null };
        set((state) => {
          state.notes[newNote.id] = newNote;
          state.noteOrder.unshift(newNote.id);
          state.activeNoteId = newNote.id;
        });
        get().actions.persist();
        return newNote;
      },
      updateNote: (id, updates) => {
        set({ isSaving: true });
        set((state) => {
          const note = state.notes[id];
          if (note) {
            Object.assign(note, { ...updates, updatedAt: Date.now() });
          }
        });
        setTimeout(() => set({ isSaving: false }), 500);
        get().actions.persist();
      },
      deleteNote: (id) => {
        set((state) => {
          delete state.notes[id];
          state.noteOrder = state.noteOrder.filter(noteId => noteId !== id);
          if (state.activeNoteId === id) {
            state.activeNoteId = state.noteOrder.length > 0 ? state.noteOrder[0] : null;
          }
        });
        get().actions.persist();
      },
      toggleFavorite: (id) => {
        set(state => {
          const note = state.notes[id];
          if (note) note.isFavorite = !note.isFavorite;
        });
        get().actions.persist();
      },
      reorderNotes: (newOrder) => {
        set({ noteOrder: newOrder });
        get().actions.persist();
      },
      getNote: (id) => get().notes[id],
      getNotes: () => {
        const { notes, noteOrder } = get();
        return noteOrder.map(id => notes[id]).filter(Boolean);
      },
      getFavoriteNotes: () => Object.values(get().notes).filter(n => n.isFavorite).sort((a, b) => b.updatedAt - a.updatedAt),
      addPrompt: (title, content) => {
        const newPrompt: Note = { id: `prompt-${uuidv4()}`, title, content, createdAt: Date.now(), updatedAt: Date.now(), tags: [], isFavorite: false, folderId: null };
        set(state => { state.prompts[newPrompt.id] = newPrompt; });
        get().actions.persist();
        return newPrompt;
      },
      updatePrompt: (id, updates) => {
        set(state => {
          const prompt = state.prompts[id];
          if (prompt) Object.assign(prompt, { ...updates, updatedAt: Date.now() });
        });
        get().actions.persist();
      },
      deletePrompt: (id) => {
        set(state => { delete state.prompts[id]; });
        get().actions.persist();
      },
      getPrompts: () => Object.values(get().prompts).sort((a, b) => b.updatedAt - a.updatedAt),
      importFiles: async (files) => {
        for (const file of files) {
          if (file.name.endsWith('.md')) {
            const content = await file.text();
            const title = file.name.replace(/\.md$/, '');
            get().actions.createNote(title, content);
          } else if (file.name.endsWith('.json')) {
            const content = await file.text();
            const data = JSON.parse(content);
            if (data.notes) set(state => { Object.assign(state.notes, data.notes); });
            if (data.prompts) set(state => { Object.assign(state.prompts, data.prompts); });
          } else if (file.name.endsWith('.zip')) {
            const zip = await JSZip.loadAsync(file);
            zip.forEach(async (relativePath, zipEntry) => {
              if (zipEntry.name.endsWith('.md')) {
                const content = await zipEntry.async('string');
                const title = zipEntry.name.replace(/\.md$/, '');
                get().actions.createNote(title, content);
              }
            });
          }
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
        if (options.format === 'json') {
            const data = JSON.stringify({ notes: get().notes, prompts: get().prompts, noteOrder: get().noteOrder }, null, 2);
            const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
            saveAs(blob, 'Orchid-Notebook-Export.json');
            return;
        }
        const zip = new JSZip();
        Object.values(get().notes).forEach(note => {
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
            zip.file(`${note.title}.md`, content);
        });
        zip.generateAsync({ type: 'blob' }).then(content => {
            saveAs(content, 'Orchid-Notebook-Export.zip');
        });
      },
      computeBacklinks: (content) => {
        const linkRegex = /\[\[(.*?)\]\]/g;
        const tagRegex = /#(\w+)/g;
        const links = [];
        const tags = [];
        let match;
        while ((match = linkRegex.exec(content)) !== null) { links.push(match[1]); }
        while ((match = tagRegex.exec(content)) !== null) { tags.push(match[1]); }
        return { links, tags };
      },
      searchNotes: (query) => set({ searchTerm: query }),
      persist: () => {
        try {
          const stateToSave = { notes: get().notes, prompts: get().prompts, noteOrder: get().noteOrder, activeNoteId: get().activeNoteId };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
        } catch (error) { console.error("Failed to save to localStorage:", error); }
      },
      reset: () => {
        localStorage.removeItem(STORAGE_KEY);
        get().actions.initialize();
      }
    },
  }))
);
export const useNotebookActions = () => useNotebookStore((state) => state.actions);
export const useNotes = () => {
    const notes = useNotebookStore((state) => state.notes);
    const noteOrder = useNotebookStore((state) => state.noteOrder);
    const searchTerm = useNotebookStore((state) => state.searchTerm);
    const orderedNotes = noteOrder.map(id => notes[id]).filter(Boolean);
    if (!searchTerm) return orderedNotes;
    return orderedNotes.filter(note =>
        note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.content.toLowerCase().includes(searchTerm.toLowerCase())
    );
};
export const usePrompts = () => useNotebookStore((state) => Object.values(state.prompts).sort((a, b) => b.updatedAt - a.updatedAt));
export const useFavoriteNotes = () => useNotebookStore((state) => Object.values(state.notes).filter(n => n.isFavorite).sort((a, b) => b.updatedAt - a.updatedAt));
export const useActiveNoteId = () => useNotebookStore((state) => state.activeNoteId);
export const useIsLoaded = () => useNotebookStore((state) => state.isLoaded);
export const useIsSaving = () => useNotebookStore((state) => state.isSaving);
export const useActiveNote = () => {
    const notes = useNotebookStore((state) => state.notes);
    const activeNoteId = useNotebookStore((state) => state.activeNoteId);
    return activeNoteId ? notes[activeNoteId] : null;
};
useNotebookStore.getState().actions.initialize();
export default useNotebookStore;
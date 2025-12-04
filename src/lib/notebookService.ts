import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { Note } from '@/types/notebook';
import { v4 as uuidv4 } from 'uuid';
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
*   **Linkable Notes**: Create wiki-style links between your notes using \`[[Note Title]]\`.
*   **Local Storage**: Everything is saved directly in your browser.
*   **Import/Export**: Easily import and export your notes.
Try creating a new note, or ask the AI assistant for help!
`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    tags: ['welcome', 'getting-started'],
    isFavorite: true,
    folderId: null,
  },
  {
    id: 'agents-md-note',
    title: 'Agents.md',
    content: `# Agents
This is a special note for defining your AI agents. You can outline their purpose, tools, and personalities here.`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    tags: ['ai', 'agents'],
    isFavorite: false,
    folderId: null,
  },
  {
    id: 'claude-skills-note',
    title: 'Claude-Skills',
    content: `# Claude Skills
Document specific skills or prompts for interacting with Claude models here. This can serve as your personal library of effective techniques.`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    tags: ['ai', 'claude', 'prompts'],
    isFavorite: false,
    folderId: null,
  },
];
interface NotebookState {
  notes: Record<string, Note>;
  activeNoteId: string | null;
  isLoaded: boolean;
  actions: {
    initialize: () => void;
    setActiveNoteId: (id: string | null) => void;
    createNote: (title: string, content?: string) => Note;
    updateNote: (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => void;
    deleteNote: (id: string) => void;
    getNote: (id: string) => Note | undefined;
    getNotes: () => Note[];
    getFavoriteNotes: () => Note[];
    importFiles: (files: File[]) => Promise<void>;
    exportNote: (id: string) => void;
  };
}
const useNotebookStore = create<NotebookState>()(
  immer((set, get) => ({
    notes: {},
    activeNoteId: null,
    isLoaded: false,
    actions: {
      initialize: () => {
        try {
          const storedState = localStorage.getItem(STORAGE_KEY);
          if (storedState) {
            const parsed = JSON.parse(storedState);
            set({ notes: parsed.notes, activeNoteId: parsed.activeNoteId, isLoaded: true });
          } else {
            const notesMap = sampleNotes.reduce((acc, note) => {
              acc[note.id] = note;
              return acc;
            }, {} as Record<string, Note>);
            set({ notes: notesMap, activeNoteId: 'welcome-note', isLoaded: true });
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ notes: notesMap, activeNoteId: 'welcome-note' }));
          }
        } catch (error) {
          console.error("Failed to initialize notebook store:", error);
          const notesMap = sampleNotes.reduce((acc, note) => {
            acc[note.id] = note;
            return acc;
          }, {} as Record<string, Note>);
          set({ notes: notesMap, activeNoteId: 'welcome-note', isLoaded: true });
        }
      },
      setActiveNoteId: (id) => {
        set((state) => {
          state.activeNoteId = id;
        });
        get().actions.persist();
      },
      createNote: (title, content = '') => {
        const newNote: Note = {
          id: uuidv4(),
          title,
          content,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          tags: [],
          isFavorite: false,
          folderId: null,
        };
        set((state) => {
          state.notes[newNote.id] = newNote;
          state.activeNoteId = newNote.id;
        });
        get().actions.persist();
        return newNote;
      },
      updateNote: (id, updates) => {
        set((state) => {
          const note = state.notes[id];
          if (note) {
            Object.assign(note, { ...updates, updatedAt: Date.now() });
          }
        });
        get().actions.persist();
      },
      deleteNote: (id) => {
        set((state) => {
          delete state.notes[id];
          if (state.activeNoteId === id) {
            const remainingNotes = Object.values(state.notes);
            state.activeNoteId = remainingNotes.length > 0 ? remainingNotes[0].id : null;
          }
        });
        get().actions.persist();
      },
      getNote: (id) => get().notes[id],
      getNotes: () => Object.values(get().notes).sort((a, b) => b.updatedAt - a.updatedAt),
      getFavoriteNotes: () => Object.values(get().notes).filter(n => n.isFavorite).sort((a, b) => b.updatedAt - a.updatedAt),
      importFiles: async (files) => {
        for (const file of files) {
          if (file.name.endsWith('.md')) {
            const content = await file.text();
            const title = file.name.replace(/\.md$/, '');
            get().actions.createNote(title, content);
          }
        }
      },
      exportNote: (id) => {
        const note = get().notes[id];
        if (!note) return;
        const blob = new Blob([note.content], { type: 'text/markdown;charset=utf-8' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${note.title}.md`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      },
      persist: () => {
        try {
          const stateToSave = {
            notes: get().notes,
            activeNoteId: get().activeNoteId,
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
        } catch (error) {
          console.error("Failed to save to localStorage:", error);
        }
      },
    },
  }))
);
// Export actions and selectors
export const useNotebookActions = () => useNotebookStore((state) => state.actions);
export const useNotes = () => useNotebookStore((state) => Object.values(state.notes).sort((a, b) => b.updatedAt - a.updatedAt));
export const useFavoriteNotes = () => useNotebookStore((state) => Object.values(state.notes).filter(n => n.isFavorite).sort((a, b) => b.updatedAt - a.updatedAt));
export const useActiveNoteId = () => useNotebookStore((state) => state.activeNoteId);
export const useIsLoaded = () => useNotebookStore((state) => state.isLoaded);
export const useActiveNote = () => {
    const notes = useNotebookStore((state) => state.notes);
    const activeNoteId = useNotebookStore((state) => state.activeNoteId);
    return activeNoteId ? notes[activeNoteId] : null;
};
// Initialize store on load
useNotebookStore.getState().actions.initialize();
export default useNotebookStore;
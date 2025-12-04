import { chatService } from './chat';
import { Note, AssistantContextConfig } from '@/types/notebook';
import { useNotebookActions } from './notebookService';
const MAX_CONTEXT_LENGTH = 8000; // Characters
export const getLinkedNotes = (content: string, allNotes: Note[]): Note[] => {
    const { computeBacklinks } = useNotebookActions.getState();
    const linkedTitles = computeBacklinks(content);
    return allNotes.filter(note => linkedTitles.includes(note.title));
};
export const buildContext = (
    currentNote: Note | null,
    allNotes: Note[],
    config: AssistantContextConfig
): string => {
  let context = "You are a helpful AI assistant integrated into the Orchid Notebook application. Your goal is to assist the user with their notes.\n\n";
  const sections: string[] = [];
  if (currentNote) {
    sections.push(`CURRENT NOTE ("${currentNote.title}"):\n---\n${currentNote.content}`);
  }
  if (config.includeLinkedNotes && currentNote) {
    const linkedNotes = getLinkedNotes(currentNote.content, allNotes);
    if (linkedNotes.length > 0) {
        sections.push("LINKED NOTES:\n" + linkedNotes.map(note => `NOTE ("${note.title}"):\n---\n${note.content}`).join('\n---\n'));
    }
  }
  if (config.includeVault) {
    const otherNotes = allNotes.filter(note => note.id !== currentNote?.id);
    if (otherNotes.length > 0) {
        sections.push("OTHER NOTES IN VAULT:\n" + otherNotes.map(note => `NOTE ("${note.title}"):\n---\n${note.content}`).join('\n---\n'));
    }
  }
  let combinedContext = "";
  const sectionBudget = Math.floor(config.maxTokens / (sections.length || 1));
  for (const section of sections) {
    combinedContext += section.slice(0, sectionBudget) + "\n\n";
  }
  return (context + combinedContext).slice(0, config.maxTokens);
};
export const askAssistant = (
  prompt: string,
  context: string,
  model: string,
  onChunk: (chunk: string) => void
) => {
  const fullPrompt = `${context}\n\nUSER QUERY: ${prompt}`;
  return chatService.sendMessage(fullPrompt, model, onChunk);
};
export const estimateTokens = (text: string): number => {
    return Math.ceil(text.length / 4);
};
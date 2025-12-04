import { chatService } from './chat';
import { Note } from '@/types/notebook';
const MAX_CONTEXT_LENGTH = 8000; // Characters
export const buildContext = (currentNote: Note | null, linkedNotes: Note[] = [], includeVault: boolean = false, allNotes: Note[] = []): string => {
  let context = "You are a helpful AI assistant integrated into the Orchid Notebook application. Your goal is to assist the user with their notes.\n\n";
  if (currentNote) {
    context += `CURRENT NOTE ("${currentNote.title}"):\n---\n${currentNote.content}\n---\n\n`;
  }
  if (linkedNotes.length > 0) {
    context += "LINKED NOTES:\n";
    for (const note of linkedNotes) {
      context += `NOTE ("${note.title}"):\n---\n${note.content}\n---\n\n`;
    }
  }
  if (includeVault) {
    context += "OTHER NOTES IN VAULT:\n";
    for (const note of allNotes) {
      if (note.id !== currentNote?.id && !linkedNotes.find(ln => ln.id === note.id)) {
        context += `NOTE ("${note.title}"):\n---\n${note.content}\n---\n\n`;
      }
    }
  }
  return context.slice(0, MAX_CONTEXT_LENGTH);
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
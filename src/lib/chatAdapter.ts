import { chatService } from './chat';
import { Note, AssistantContextConfig } from '@/types/notebook';
import useNotebookStore from './notebookService';
export const getLinkedNotes = (content: string, allNotes: Note[]): Note[] => {
    const computeBacklinks = useNotebookStore.getState().actions.computeBacklinks;
    const links = computeBacklinks(content);
    return allNotes.filter(note => links.includes(note.title));
};
export const buildContext = (
    currentNote: Note | null,
    allNotes: Note[],
    config: AssistantContextConfig
): string => {
  let context = "You are a helpful AI assistant integrated into the Orchid Notebook application.\n\n";
  const sections: { priority: number, title: string, content: string }[] = [];
  const formatNoteContent = (note: Note) => {
    let content = `NOTE ("${note.title}"):\n`;
    if (config.includeFolders && note.path) {
        content += `Path: ${note.path}\n`;
    }
    content += `---\n${note.content}`;
    return content;
  };
  if (currentNote) {
    sections.push({ priority: 1, title: `CURRENT NOTE`, content: formatNoteContent(currentNote) });
  }
  if (config.includeLinkedNotes && currentNote) {
    const linkedNotes = getLinkedNotes(currentNote.content, allNotes);
    if (linkedNotes.length > 0) {
        sections.push({ priority: 2, title: "LINKED NOTES", content: linkedNotes.map(formatNoteContent).join('\n\n') });
    }
  }
  if (config.includeVault) {
    const otherNotes = allNotes.filter(note => note.id !== currentNote?.id);
    if (otherNotes.length > 0) {
        sections.push({ priority: 3, title: "OTHER NOTES IN VAULT", content: otherNotes.map(formatNoteContent).join('\n\n') });
    }
  }
  sections.sort((a, b) => a.priority - b.priority);
  let combinedContent = "";
  let remainingTokens = config.maxTokens;
  for (const section of sections) {
    if (remainingTokens <= 0) break;
    const sectionHeader = `${section.title}:\n---\n`;
    const truncatedContent = section.content.slice(0, remainingTokens - sectionHeader.length);
    combinedContent += sectionHeader + truncatedContent + "\n\n";
    remainingTokens -= (sectionHeader.length + truncatedContent.length);
  }
  return (context + combinedContent).slice(0, config.maxTokens);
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
    return Math.ceil(text.length / 4); // Rough estimate
};
export const exportTranscript = (conversation: { role: 'user' | 'assistant', content: string }[]): { md: string, json: string } => {
    const md = conversation.map(msg => `**${msg.role === 'user' ? 'You' : 'Assistant'}**:\n\n${msg.content}`).join('\n\n---\n\n');
    const json = JSON.stringify(conversation, null, 2);
    return { md, json };
};
export const getPresets = () => {
    return Object.values(useNotebookStore.getState().prompts);
};
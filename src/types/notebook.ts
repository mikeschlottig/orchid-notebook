export interface Backlink {
  type: 'outgoing' | 'incoming';
  targetTitle: string;
  sourceNoteId: string;
}
export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  tags: string[];
  isFavorite: boolean;
  folderId: string | null;
  backlinks?: Backlink[];
}
export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
}
export type VFSNode = (Note & { type: 'note' }) | (Folder & { type: 'folder', children: VFSNode[] });
export interface ExportOptions {
  includeLinked: boolean;
  includeFrontmatter: boolean;
  attachments: boolean; // Mock for Phase 1
  format: 'md' | 'zip' | 'json';
}
export interface AssistantContextConfig {
  includeLinkedNotes: boolean;
  includeVault: boolean;
  maxTokens: number;
}
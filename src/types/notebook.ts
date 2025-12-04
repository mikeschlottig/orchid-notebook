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
  path?: string;
}
export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  children?: VFSNode[];
  path?: string;
}
export type VFSNode = (Note & { type: 'note' }) | (Folder & { type: 'folder', children: VFSNode[] });
export interface ExportOptions {
  includeLinked: boolean;
  includeFrontmatter: boolean;
  attachments: boolean;
  format: 'md' | 'zip' | 'json';
  includeGraph?: boolean;
}
export interface AssistantContextConfig {
  includeLinkedNotes: boolean;
  includeVault: boolean;
  maxTokens: number;
  includeFolders?: boolean;
}
export interface GraphNode {
  id: string;
  title: string;
  links: string[];
}
export interface ImportResult {
  success: number;
  errors: string[];
  structure: VFSNode[];
}
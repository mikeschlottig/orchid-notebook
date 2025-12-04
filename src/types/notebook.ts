export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  tags: string[];
  isFavorite: boolean;
  folderId: string | null;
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
  format: 'md' | 'zip' | 'json';
}
export interface AssistantContextConfig {
  includeLinkedNotes: boolean;
  includeVault: boolean;
  maxTokens: number;
}
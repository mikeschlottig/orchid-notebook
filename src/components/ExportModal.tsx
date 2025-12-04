import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import useNotebookStore, { useNotebookActions, useActiveNoteId, useSyncStatus } from '@/lib/notebookService';
import { useTheme } from '@/hooks/use-theme';
import { Sun, Moon, UploadCloud, Github } from 'lucide-react';
import { Progress } from './ui/progress';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Input } from './ui/input';
import { Skeleton } from './ui/skeleton';
import { toast } from 'sonner';
interface ExportModalProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}
const exportSchema = z.object({
  format: z.enum(['md', 'zip', 'json']),
  includeFrontmatter: z.boolean(),
  attachments: z.boolean(),
  syncToCloud: z.boolean(),
});
type ExportFormData = z.infer<typeof exportSchema>;
const shortcuts = [
    { key: 'Cmd/Ctrl + N', action: 'New Note' },
    { key: 'Cmd/Ctrl + S', action: 'Sync to Cloud' },
    { key: 'Cmd/Ctrl + I', action: 'Open Settings' },
    { key: 'Cmd/Ctrl + K', action: 'Open AI Assistant' },
    { key: 'Cmd/Ctrl + G', action: 'Open GitHub Import' },
];
const getSessionId = () => localStorage.getItem('orchid:session:id') || 'default-session';
export function ExportModal({ isOpen, onOpenChange }: ExportModalProps) {
  const { exportVault, exportNote, importFiles, reset, importFromGitHub, syncToServer } = useNotebookActions();
  const activeNoteId = useActiveNoteId();
  const { isDark, toggleTheme } = useTheme();
  const { status } = useSyncStatus();
  const [isDragging, setIsDragging] = useState(false);
  const [repo, setRepo] = useState('');
  const [isImportingGit, setIsImportingGit] = useState(false);
  const { control, handleSubmit, watch } = useForm<ExportFormData>({
    resolver: zodResolver(exportSchema),
    defaultValues: { format: 'zip', includeFrontmatter: true, attachments: false, syncToCloud: false },
  });
  const format = watch('format');
  const storageUsage = useMemo(() => {
    const data = localStorage.getItem('orchid:notebooks:v1');
    const size = data ? new TextEncoder().encode(data).length : 0;
    const percentage = Math.min((size / (5 * 1024 * 1024)) * 100, 100);
    return { size, percentage };
  }, [isOpen]);
  const handleGitImport = async () => {
    if (!repo) return;
    setIsImportingGit(true);
    try {
      await importFromGitHub(repo);
      toast.success(`Successfully imported from ${repo}`);
    } catch (error) {
      toast.error("Failed to import from GitHub.");
    } finally {
      setIsImportingGit(false);
      onOpenChange(false);
    }
  };
  const onSubmit = async (data: ExportFormData) => {
    if (data.format === 'md' && activeNoteId) {
      exportNote(activeNoteId, { includeFrontmatter: data.includeFrontmatter });
    } else {
      exportVault({ ...data, includeLinked: false }); // includeLinked not implemented
    }
    if (data.syncToCloud) {
      await syncToServer();
      toast.success("Vault synced to cloud.");
    }
    onOpenChange(false);
  };
  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      importFiles(Array.from(e.dataTransfer.files));
      onOpenChange(false);
    }
  };
  const handleExportToCloud = async () => {
    const state = useNotebookStore.getState();
    const dataToSave = { notes: state.notes, prompts: state.prompts, noteOrder: state.noteOrder, activeNoteId: state.activeNoteId };
    try {
        await fetch('/api/notebook/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId: getSessionId(), notebookId: 'default', data: dataToSave })
        });
        toast.success('Vault state exported to cloud.');
    } catch (error) {
        toast.error('Failed to export to cloud.');
    }
  };
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader><DialogTitle>Settings & Data</DialogTitle><DialogDescription>Manage theme, data, and keyboard shortcuts.</DialogDescription></DialogHeader>
        <Tabs defaultValue="export" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="export">Export</TabsTrigger>
            <TabsTrigger value="import">Import</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="shortcuts">Shortcuts</TabsTrigger>
          </TabsList>
          <TabsContent value="export" className="py-4">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="space-y-4">
                <Controller name="format" control={control} render={({ field }) => (<Select onValueChange={field.onChange} defaultValue={field.value}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="zip">ZIP (all notes)</SelectItem><SelectItem value="md">Markdown (current note)</SelectItem><SelectItem value="json">JSON (full vault)</SelectItem></SelectContent></Select>)} />
                <div className="flex items-center space-x-2"><Controller name="includeFrontmatter" control={control} render={({ field }) => <Checkbox id="frontmatter" checked={field.value} onCheckedChange={field.onChange} />} /><Label htmlFor="frontmatter">Include frontmatter (metadata)</Label></div>
                <div className="flex items-center space-x-2"><Controller name="attachments" control={control} render={({ field }) => <Checkbox id="attachments" checked={field.value} onCheckedChange={field.onChange} />} /><Label htmlFor="attachments">Include attachments (mock)</Label></div>
                <div className="flex items-center space-x-2"><Controller name="syncToCloud" control={control} render={({ field }) => <Checkbox id="sync" checked={field.value} onCheckedChange={field.onChange} />} /><Label htmlFor="sync">Sync to Cloud after export</Label></div>
              </div>
              <Button type="submit" className="w-full">Export {format === 'md' ? 'Note' : 'Vault'}</Button>
            </form>
          </TabsContent>
          <TabsContent value="import" className="py-4 space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-2">Import from Files</h3>
              <div onDragEnter={() => setIsDragging(true)} onDragLeave={() => setIsDragging(false)} onDragOver={(e) => e.preventDefault()} onDrop={handleFileDrop} className={`p-6 border-2 border-dashed rounded-md text-center transition-colors ${isDragging ? 'border-primary bg-primary/10' : ''}`}>
                <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">Drag & drop .md, .zip, or .json files here</p>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-medium mb-2">Import from GitHub</h3>
              <div className="flex gap-2">
                <Input placeholder="e.g., username/repo-name" value={repo} onChange={e => setRepo(e.target.value)} disabled={isImportingGit} />
                <Button onClick={handleGitImport} disabled={!repo || isImportingGit}>
                  {isImportingGit ? <Skeleton className="h-4 w-20" /> : <><Github className="size-4 mr-2" /> Import</>}
                </Button>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="settings" className="py-4 space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-2">Theme</h3>
              <Button type="button" variant="outline" onClick={toggleTheme} className="w-full">{isDark ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}Switch to {isDark ? 'Light' : 'Dark'} Mode</Button>
            </div>
            <div>
              <h3 className="text-lg font-medium mb-2">Storage</h3>
              <div className="space-y-2">
                <Label>Local Storage Usage</Label>
                <Progress value={storageUsage.percentage} />
                <p className="text-sm text-muted-foreground">Using {(storageUsage.size / 1024).toFixed(2)} KB of ~5 MB. | Server: ~50% of 10MB (mock)</p>
                <div className="flex gap-2">
                  <Button onClick={() => syncToServer()} disabled={status === 'syncing'}>{status === 'syncing' ? 'Syncing...' : 'Sync to Cloud'}</Button>
                  <Button variant="secondary" onClick={handleExportToCloud}>Export to Cloud</Button>
                  <AlertDialog>
                      <AlertDialogTrigger asChild><Button variant="destructive-outline">Clear All Data</Button></AlertDialogTrigger>
                      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle><AlertDialogDescription>This will delete all local data from your browser. This action cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={reset} className="bg-destructive hover:bg-destructive/90">Delete Everything</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="shortcuts" className="py-4">
            <Table><TableHeader><TableRow><TableHead>Key</TableHead><TableHead>Action</TableHead></TableRow></TableHeader><TableBody>{shortcuts.map(s => <TableRow key={s.key}><TableCell><kbd className="px-2 py-1.5 text-xs font-semibold text-gray-800 bg-gray-100 border border-gray-200 rounded-lg dark:bg-gray-600 dark:text-gray-100 dark:border-gray-500">{s.key}</kbd></TableCell><TableCell>{s.action}</TableCell></TableRow>)}</TableBody></Table>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
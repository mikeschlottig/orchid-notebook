import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNotebookActions, useActiveNoteId } from '@/lib/notebookService';
import { useTheme } from '@/hooks/use-theme';
import { Sun, Moon, UploadCloud } from 'lucide-react';
import { Progress } from './ui/progress';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
interface ExportModalProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}
const exportSchema = z.object({
  format: z.enum(['md', 'zip', 'json']),
  includeFrontmatter: z.boolean(),
  includeLinked: z.boolean(),
  attachments: z.boolean(),
});
type ExportFormData = z.infer<typeof exportSchema>;
const shortcuts = [
    { key: 'Cmd/Ctrl + N', action: 'New Note' },
    { key: 'Cmd/Ctrl + S', action: 'Save (Auto)' },
    { key: 'Cmd/Ctrl + P', action: 'Toggle Preview' },
    { key: 'Cmd/Ctrl + K', action: 'Open AI Assistant' },
];
export function ExportModal({ isOpen, onOpenChange }: ExportModalProps) {
  const { exportVault, exportNote, importFiles, reset } = useNotebookActions();
  const activeNoteId = useActiveNoteId();
  const { isDark, toggleTheme } = useTheme();
  const [isDragging, setIsDragging] = useState(false);
  const { control, handleSubmit, watch } = useForm<ExportFormData>({
    resolver: zodResolver(exportSchema),
    defaultValues: { format: 'zip', includeFrontmatter: true, includeLinked: false, attachments: false },
  });
  const format = watch('format');
  const storageUsage = useMemo(() => {
    const data = localStorage.getItem('orchid:notebooks:v1');
    const size = data ? new TextEncoder().encode(data).length : 0;
    const percentage = Math.min((size / (5 * 1024 * 1024)) * 100, 100);
    return { size, percentage };
  }, [isOpen]);
  const onSubmit = (data: ExportFormData) => {
    if (data.format === 'md' && activeNoteId) {
      exportNote(activeNoteId, { includeFrontmatter: data.includeFrontmatter });
    } else {
      exportVault(data);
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
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader><DialogTitle>Settings & Data</DialogTitle><DialogDescription>Manage theme, data, and keyboard shortcuts.</DialogDescription></DialogHeader>
        <div className="grid gap-6 py-4">
          <div>
            <h3 className="text-lg font-medium mb-2">Import Data</h3>
            <div onDragEnter={() => setIsDragging(true)} onDragLeave={() => setIsDragging(false)} onDragOver={(e) => e.preventDefault()} onDrop={handleFileDrop} className={`p-6 border-2 border-dashed rounded-md text-center transition-colors ${isDragging ? 'border-primary bg-primary/10' : ''}`}>
              <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">Drag & drop .md, .zip, or .json files here</p>
            </div>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-2">Export Options</h3>
              <div className="space-y-4">
                <Controller name="format" control={control} render={({ field }) => (<Select onValueChange={field.onChange} defaultValue={field.value}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="zip">ZIP (all notes)</SelectItem><SelectItem value="md">Markdown (current note)</SelectItem><SelectItem value="json">JSON (full vault)</SelectItem></SelectContent></Select>)} />
                <div className="flex items-center space-x-2"><Controller name="includeFrontmatter" control={control} render={({ field }) => <Checkbox id="frontmatter" checked={field.value} onCheckedChange={field.onChange} />} /><Label htmlFor="frontmatter">Include frontmatter (metadata)</Label></div>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit">Export {format === 'md' ? 'Note' : 'Vault'}</Button>
            </DialogFooter>
          </form>
          <div>
            <h3 className="text-lg font-medium mb-2">Theme</h3>
            <Button type="button" variant="outline" onClick={toggleTheme} className="w-full">{isDark ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}Switch to {isDark ? 'Light' : 'Dark'} Mode</Button>
          </div>
          <div>
            <h3 className="text-lg font-medium mb-2">Keyboard Shortcuts</h3>
            <Table><TableHeader><TableRow><TableHead>Key</TableHead><TableHead>Action</TableHead></TableRow></TableHeader><TableBody>{shortcuts.map(s => <TableRow key={s.key}><TableCell>{s.key}</TableCell><TableCell>{s.action}</TableCell></TableRow>)}</TableBody></Table>
          </div>
          <div>
            <h3 className="text-lg font-medium mb-2">Storage</h3>
            <div className="space-y-2">
                <Progress value={storageUsage.percentage} />
                <p className="text-sm text-muted-foreground">Using {(storageUsage.size / 1024).toFixed(2)} KB of ~5 MB. {storageUsage.percentage > 80 && <span className="text-destructive">Warning: High usage.</span>}</p>
                <AlertDialog>
                    <AlertDialogTrigger asChild><Button variant="destructive-outline">Clear All Data</Button></AlertDialogTrigger>
                    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle><AlertDialogDescription>This will delete all notes and prompts from your browser. This action cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={reset} className="bg-destructive hover:bg-destructive/90">Delete Everything</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                </AlertDialog>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
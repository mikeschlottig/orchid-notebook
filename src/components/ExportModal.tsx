import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNotebookActions } from '@/lib/notebookService';
import { useTheme } from '@/hooks/use-theme';
import { Sun, Moon } from 'lucide-react';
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
export function ExportModal({ isOpen, onOpenChange }: ExportModalProps) {
  const { exportVault } = useNotebookActions();
  const { isDark, toggleTheme } = useTheme();
  const { control, handleSubmit, watch } = useForm<ExportFormData>({
    resolver: zodResolver(exportSchema),
    defaultValues: {
      format: 'zip',
      includeFrontmatter: true,
      includeLinked: false,
      attachments: false,
    },
  });
  const onSubmit = (data: ExportFormData) => {
    exportVault(data);
    onOpenChange(false);
  };
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settings & Export</DialogTitle>
          <DialogDescription>
            Configure your export settings and manage your notebook.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <h3 className="text-lg font-medium mb-2">Export Options</h3>
            <div className="space-y-4">
              <div>
                <Label>Format</Label>
                <Controller
                  name="format"
                  control={control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="zip">ZIP (all notes)</SelectItem>
                        <SelectItem value="md" disabled>Markdown (current note only)</SelectItem>
                        <SelectItem value="json" disabled>JSON (coming soon)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="flex items-center space-x-2">
                <Controller name="includeFrontmatter" control={control} render={({ field }) => <Checkbox id="frontmatter" checked={field.value} onCheckedChange={field.onChange} />} />
                <Label htmlFor="frontmatter">Include frontmatter (metadata)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Controller name="includeLinked" control={control} render={({ field }) => <Checkbox id="linked" checked={field.value} onCheckedChange={field.onChange} disabled />} />
                <Label htmlFor="linked" className="text-muted-foreground">Include linked notes (coming soon)</Label>
              </div>
            </div>
          </div>
          <div>
            <h3 className="text-lg font-medium mb-2">Theme</h3>
            <Button type="button" variant="outline" onClick={toggleTheme} className="w-full">
              {isDark ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
              Switch to {isDark ? 'Light' : 'Dark'} Mode
            </Button>
          </div>
          <DialogFooter>
            <Button type="submit">Export Vault</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useHotkeys } from 'react-hotkeys-hook';
import { AppLayout } from '@/components/layout/AppLayout';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { EditorPane } from '@/components/EditorPane';
import { RightCabinet } from '@/components/RightCabinet';
import { Button } from '@/components/ui/button';
import { Sparkles, Download, Plus, Search, Cloud, CloudOff, CloudCog } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
import { useNotebookActions, useActiveNote, useSyncStatus } from '@/lib/notebookService';
import { ExportModal } from '@/components/ExportModal';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useIsMobile } from '@/hooks/use-mobile';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
export function HomePage() {
  const [isCabinetOpen, setIsCabinetOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const { createNote, searchNotes, syncToServer } = useNotebookActions();
  const activeNote = useActiveNote();
  const { status, lastSynced } = useSyncStatus();
  const isMobile = useIsMobile();
  useHotkeys('meta+s', (e) => { e.preventDefault(); syncToServer(); }, [syncToServer]);
  useHotkeys('meta+i', (e) => { e.preventDefault(); setIsExportModalOpen(true); }, [setIsExportModalOpen]);
  useHotkeys('meta+k', (e) => { e.preventDefault(); setIsCabinetOpen(true); }, [setIsCabinetOpen]);
  useHotkeys('meta+n', (e) => { e.preventDefault(); createNote('Untitled Note'); }, [createNote]);
  const wordCount = activeNote?.content.split(/\s+/).filter(Boolean).length || 0;
  const SyncIndicator = () => {
    switch (status) {
      case 'syncing':
        return <Badge variant="secondary" className="animate-pulse"><CloudCog className="size-3 mr-1" />Syncing...</Badge>;
      case 'synced':
        return <Badge variant="secondary"><Cloud className="size-3 mr-1 text-green-500" />Synced</Badge>;
      case 'error':
        return <Badge variant="destructive"><CloudOff className="size-3 mr-1" />Sync Error</Badge>;
      default:
        return <Badge variant="outline"><Cloud className="size-3 mr-1" />Idle</Badge>;
    }
  };
  return (
    <div className="h-screen bg-background text-foreground overflow-hidden">
      <AppLayout container={false} className="h-full p-0">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col">
          <main className="py-4 md:py-6 lg:py-8 h-full flex flex-col">
            <header className="flex items-center gap-2 mb-4">
              {isMobile && <SidebarTrigger />}
              <div className="relative flex-1">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input placeholder="Search all notes..." className="pl-8" onChange={(e) => searchNotes(e.target.value)} />
              </div>
              <Button variant="ghost" size="sm" onClick={() => createNote('Untitled Note')}><Plus className="size-4 mr-2" /> New</Button>
              <Button variant="ghost" size="icon" onClick={() => setIsExportModalOpen(true)}><Download className="size-4" /></Button>
              <ThemeToggle className="relative top-0 right-0" />
              <Button variant="ghost" size="icon" onClick={() => setIsCabinetOpen(true)} className="text-primary hover:text-primary/80"><Sparkles className="size-4" /></Button>
            </header>
            <div className="flex-1 overflow-hidden border rounded-lg shadow-soft">
              <ResizablePanelGroup direction={isMobile ? 'vertical' : 'horizontal'} className="h-full w-full">
                <ResizablePanel defaultSize={25} minSize={15} className="hidden md:block">
                  {/* AppSidebar is rendered by AppLayout and will appear here */}
                </ResizablePanel>
                <ResizableHandle withHandle className="hidden md:flex" />
                <ResizablePanel defaultSize={75}>
                  <EditorPane />
                </ResizablePanel>
              </ResizablePanelGroup>
            </div>
            <footer className="p-2 text-xs text-muted-foreground flex items-center justify-between mt-2">
              <div className="flex items-center gap-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild><Button variant="ghost" size="sm" onClick={syncToServer}><SyncIndicator /></Button></TooltipTrigger>
                    <TooltipContent><p>Last synced: {lastSynced ? new Date(lastSynced).toLocaleTimeString() : 'Never'}</p></TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <span>Word Count: {wordCount}</span>
              </div>
              <div className="hidden md:block">
                <span>Built with ❤��� at Cloudflare</span>
              </div>
              <span>{activeNote ? `Updated: ${new Date(activeNote.updatedAt).toLocaleTimeString()}` : ''}</span>
            </footer>
          </main>
        </motion.div>
        <RightCabinet isOpen={isCabinetOpen} onOpenChange={setIsCabinetOpen} />
        <ExportModal isOpen={isExportModalOpen} onOpenChange={setIsExportModalOpen} />
        <Toaster />
      </AppLayout>
    </div>
  );
}
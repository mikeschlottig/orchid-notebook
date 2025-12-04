import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { EditorPane } from '@/components/EditorPane';
import { RightCabinet } from '@/components/RightCabinet';
import { Button } from '@/components/ui/button';
import { Sparkles, AlertTriangle, Download, Plus, Search } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
import { useIsLoaded, useNotebookActions, useActiveNote, useIsSaving } from '@/lib/notebookService';
import { ExportModal } from '@/components/ExportModal';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useIsMobile } from '@/hooks/use-mobile';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
export function HomePage() {
  const [isCabinetOpen, setIsCabinetOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const isLoaded = useIsLoaded();
  const isSaving = useIsSaving();
  const { initialize, createNote, searchNotes } = useNotebookActions();
  const activeNote = useActiveNote();
  const isMobile = useIsMobile();
  useEffect(() => {
    if (!isLoaded) {
      initialize();
    }
  }, [isLoaded, initialize]);
  const wordCount = activeNote?.content.split(/\s+/).filter(Boolean).length || 0;
  return (
    <div className="h-screen bg-background text-foreground">
      <AppLayout container={false} className="h-full p-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col">
          <main className="py-8 md:py-10 lg:py-12 h-full flex flex-col">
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
              <ResizablePanelGroup direction="horizontal" className="h-full w-full">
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
                <span>Word Count: {wordCount}</span>
                {isSaving && <Badge variant="secondary" className="animate-pulse">Saving...</Badge>}
              </div>
              <div className="flex items-center justify-center gap-2">
                <AlertTriangle className="size-3" />
                <span>AI requests are rate-limited. Built with ❤️ at Cloudflare.</span>
              </div>
              <span>{activeNote ? `Updated: ${new Date(activeNote.updatedAt).toLocaleTimeString()}` : ''}</span>
            </footer>
          </main>
        </div>
        <RightCabinet isOpen={isCabinetOpen} onOpenChange={setIsCabinetOpen} />
        <ExportModal isOpen={isExportModalOpen} onOpenChange={setIsExportModalOpen} />
        <Toaster />
      </AppLayout>
    </div>
  );
}
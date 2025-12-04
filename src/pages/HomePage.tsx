import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { EditorPane } from '@/components/EditorPane';
import { RightCabinet } from '@/components/RightCabinet';
import { Button } from '@/components/ui/button';
import { Sparkles, AlertTriangle, Download, Plus, Menu } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
import { useIsLoaded, useNotebookActions, useActiveNote } from '@/lib/notebookService';
import { ExportModal } from '@/components/ExportModal';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useIsMobile } from '@/hooks/use-mobile';
export function HomePage() {
  const [isCabinetOpen, setIsCabinetOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const isLoaded = useIsLoaded();
  const { initialize, createNote } = useNotebookActions();
  const activeNote = useActiveNote();
  const isMobile = useIsMobile();
  useEffect(() => {
    if (!isLoaded) {
      initialize();
    }
  }, [isLoaded, initialize]);
  const wordCount = activeNote?.content.split(/\s+/).filter(Boolean).length || 0;
  return (
    <div className="max-w-screen-2xl mx-auto h-screen overflow-hidden">
        <AppLayout container={false} className="h-full p-0">
            <main className="h-full flex flex-col">
                <header className="flex items-center p-2 border-b gap-2">
                    {isMobile && <SidebarTrigger />}
                    <Button variant="ghost" size="sm" onClick={() => createNote('Untitled Note')}>
                        <Plus className="size-4 mr-2" /> New Note
                    </Button>
                    <div className="flex-1" />
                    <Button variant="ghost" size="icon" onClick={() => setIsExportModalOpen(true)}>
                        <Download className="size-4" />
                    </Button>
                    <ThemeToggle className="relative top-0 right-0" />
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsCabinetOpen(true)}
                        className="text-primary hover:text-primary/80"
                    >
                        <Sparkles className="size-4" />
                    </Button>
                </header>
                <div className="flex-1 overflow-hidden">
                    <ResizablePanelGroup direction="horizontal" className="h-full w-full">
                        <ResizablePanel defaultSize={25} minSize={15} className="hidden md:block">
                            {/* AppSidebar is rendered by AppLayout */}
                        </ResizablePanel>
                        <ResizableHandle withHandle className="hidden md:flex" />
                        <ResizablePanel defaultSize={75}>
                            <EditorPane />
                        </ResizablePanel>
                    </ResizablePanelGroup>
                </div>
                <footer className="p-2 border-t text-xs text-muted-foreground flex items-center justify-between">
                    <span>Word Count: {wordCount}</span>
                    <div className="flex items-center justify-center gap-2">
                        <AlertTriangle className="size-3" />
                        <span>AI requests are rate-limited. Built with ❤️ at Cloudflare.</span>
                    </div>
                    <span>{activeNote ? `Last updated: ${new Date(activeNote.updatedAt).toLocaleTimeString()}` : ''}</span>
                </footer>
            </main>
            <RightCabinet isOpen={isCabinetOpen} onOpenChange={setIsCabinetOpen} />
            <ExportModal isOpen={isExportModalOpen} onOpenChange={setIsExportModalOpen} />
            <Toaster />
        </AppLayout>
    </div>
  );
}
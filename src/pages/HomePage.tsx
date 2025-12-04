import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useHotkeys } from 'react-hotkeys-hook';
import { ThemeToggle } from '@/components/ThemeToggle';
import { EditorPane } from '@/components/EditorPane';
import { RightCabinet } from '@/components/RightCabinet';
import { Button } from '@/components/ui/button';
import { Sparkles, Download, Plus, Search, Cloud, CloudOff, CloudCog } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
import { useNotebookActions, useActiveNote, useSyncStatus, useSearchResults, useSearchTerm } from '@/lib/notebookService';
import { ExportModal } from '@/components/ExportModal';
import { Sidebar, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from '@/components/app-sidebar';
import { useIsMobile } from '@/hooks/use-mobile';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger, PopoverAnchor } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
export function HomePage() {
  const [isCabinetOpen, setIsCabinetOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const { createNote, setSearchTerm, syncToServer, setActiveNoteId } = useNotebookActions();
  const activeNote = useActiveNote();
  const { status, lastSynced } = useSyncStatus();
  const isMobile = useIsMobile();
  const searchResults = useSearchResults();
  const searchTerm = useSearchTerm();
  useHotkeys('meta+s', (e) => { e.preventDefault(); syncToServer(); toast.info("Syncing to cloud..."); });
  useHotkeys('meta+i', (e) => { e.preventDefault(); setIsExportModalOpen(true); });
  useHotkeys('meta+k', (e) => { e.preventDefault(); setIsCabinetOpen(true); });
  useHotkeys('meta+n', (e) => { e.preventDefault(); createNote('Untitled Note'); });
  const wordCount = activeNote?.content.split(/\s+/).filter(Boolean).length || 0;
  const SyncIndicator = () => {
    const indicatorMap = {
      syncing: { icon: <CloudCog className="size-3 mr-1 animate-spin" />, text: 'Syncing...', badge: 'secondary' as const },
      synced: { icon: <Cloud className="size-3 mr-1 text-green-500" />, text: 'Synced', badge: 'secondary' as const },
      error: { icon: <CloudOff className="size-3 mr-1 text-destructive" />, text: 'Sync Error', badge: 'destructive' as const },
      idle: { icon: <Cloud className="size-3 mr-1" />, text: 'Up to date', badge: 'outline' as const },
    };
    const current = indicatorMap[status] || indicatorMap.idle;
    return <Badge variant={current.badge}>{current.icon}{current.text}</Badge>;
  };
  return (
    <SidebarProvider>
      <div className="h-screen bg-background text-foreground overflow-hidden flex">
        <AppSidebar />
        <main className="flex-1 flex flex-col h-full">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col w-full">
            <div className="py-4 md:py-6 lg:py-8 h-full flex flex-col">
              <header className="flex items-center gap-2 mb-4">
                {isMobile && <SidebarTrigger />}
                <Popover open={!isMobile && searchTerm.length > 1 && searchResults.length > 0}>
                  <PopoverAnchor asChild><div className="relative flex-1"><Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" /><Input placeholder="Search all notes..." className="pl-8" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div></PopoverAnchor>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                    <ScrollArea className="h-64"><div className="py-1">{searchResults.slice(0, 10).map(({ note, score }) => (<Button key={note.id} variant="ghost" className="w-full h-auto justify-start text-left flex flex-col items-start p-2" onClick={() => { setActiveNoteId(note.id); }}><div className="flex justify-between w-full items-center"><span className="font-medium text-sm">{note.title}</span><Badge variant="outline" className="text-xs">{score.toFixed(2)}</Badge></div><p className="text-xs text-muted-foreground line-clamp-1 font-normal">{note.content.slice(0, 100)}...</p></Button>))}</div></ScrollArea>
                  </PopoverContent>
                </Popover>
                <Button variant="ghost" size="sm" onClick={() => createNote('Untitled Note')}><Plus className="size-4 mr-2" /> New</Button>
                <Button variant="ghost" size="icon" onClick={() => setIsExportModalOpen(true)}><Download className="size-4" /></Button>
                <ThemeToggle className="relative top-0 right-0" />
                <Button variant="ghost" size="icon" onClick={() => setIsCabinetOpen(true)} className="text-primary hover:text-primary/80"><Sparkles className="size-4" /></Button>
              </header>
              <div className="flex-1 overflow-hidden border rounded-lg shadow-soft"><EditorPane /></div>
              <footer className="p-2 text-xs text-muted-foreground flex items-center justify-between mt-2">
                <div className="flex items-center gap-2">
                  <TooltipProvider><Tooltip><TooltipTrigger asChild><Button variant="ghost" size="sm" onClick={syncToServer}><SyncIndicator /></Button></TooltipTrigger><TooltipContent><p>Last synced: {lastSynced ? new Date(lastSynced).toLocaleString() : 'Never'}</p></TooltipContent></Tooltip></TooltipProvider>
                  <span>Words: {wordCount}</span>
                </div>
                <div className="hidden md:block text-center"><span>Built with ❤️ at Cloudflare.</span><p className="text-muted-foreground/80">AI requests limited across all user apps; monitor usage.</p></div>
                <span>{activeNote ? `Updated: ${new Date(activeNote.updatedAt).toLocaleTimeString()}` : ''}</span>
              </footer>
            </div>
          </motion.div>
        </main>
        <RightCabinet isOpen={isCabinetOpen} onOpenChange={setIsCabinetOpen} />
        <ExportModal isOpen={isExportModalOpen} onOpenChange={setIsExportModalOpen} />
        <Toaster />
      </div>
    </SidebarProvider>
  );
}
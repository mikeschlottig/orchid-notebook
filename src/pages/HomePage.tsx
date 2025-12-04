import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useHotkeys } from 'react-hotkeys-hook';
import { AppLayout } from '@/components/layout/AppLayout';
import { ThemeToggle } from '@/components/ThemeToggle';
import { EditorPane } from '@/components/EditorPane';
import { RightCabinet } from '@/components/RightCabinet';
import { Button } from '@/components/ui/button';
import { Sparkles, Download, Plus, Search, Cloud, CloudOff, CloudCog } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
import { useNotebookActions, useActiveNote, useSyncStatus, useSearchResults, useSearchTerm } from '@/lib/notebookService';
import { ExportModal } from '@/components/ExportModal';
import { SidebarTrigger } from '@/components/ui/sidebar';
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
  useHotkeys('meta+s', (e) => { e.preventDefault(); syncToServer(); toast.info("Syncing to cloud..."); }, [syncToServer]);
  useHotkeys('meta+i', (e) => { e.preventDefault(); setIsExportModalOpen(true); }, [setIsExportModalOpen]);
  useHotkeys('meta+k', (e) => { e.preventDefault(); setIsCabinetOpen(true); }, [setIsCabinetOpen]);
  useHotkeys('meta+n', (e) => { e.preventDefault(); createNote('Untitled Note'); }, [createNote]);
  useHotkeys('meta+g', (e) => { e.preventDefault(); setIsExportModalOpen(true); toast.info("Open settings to import from GitHub."); }, [setIsExportModalOpen]);
  const wordCount = activeNote?.content.split(/\s+/).filter(Boolean).length || 0;
  const SyncIndicator = () => {
    const indicatorMap = {
      syncing: { icon: <CloudCog className="size-3 mr-1" />, text: 'Syncing...', badge: 'secondary' as const, pulse: true },
      synced: { icon: <Cloud className="size-3 mr-1 text-green-500" />, text: 'Synced', badge: 'secondary' as const, pulse: false },
      error: { icon: <CloudOff className="size-3 mr-1" />, text: 'Sync Error', badge: 'destructive' as const, pulse: false },
      idle: { icon: <Cloud className="size-3 mr-1" />, text: 'Idle', badge: 'outline' as const, pulse: false },
    };
    const current = indicatorMap[status] || indicatorMap.idle;
    return (
      <Badge variant={current.badge} className={current.pulse ? 'animate-pulse' : ''}>
        {current.icon}{current.text}
      </Badge>
    );
  };
  return (
    <div className="h-screen bg-background text-foreground overflow-hidden">
      <AppLayout container={false} className="h-full p-0">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col">
          <main className="py-4 md:py-6 lg:py-8 h-full flex flex-col">
            <header className="flex items-center gap-2 mb-4">
              {isMobile && <SidebarTrigger />}
              <Popover open={searchTerm.length > 1 && searchResults.length > 0}>
                <PopoverAnchor asChild>
                  <div className="relative flex-1">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      placeholder="Search all notes..."
                      className="pl-8"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </PopoverAnchor>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                  <ScrollArea className="h-64">
                    <div className="py-1">
                      {searchResults.slice(0, 10).map(({ note, score }) => (
                        <Button
                          key={note.id}
                          variant="ghost"
                          className="w-full h-auto justify-start text-left flex flex-col items-start p-2"
                          onClick={() => { setActiveNoteId(note.id); }}
                        >
                          <div className="flex justify-between w-full items-center">
                            <span className="font-medium text-sm">{note.title}</span>
                            <Badge variant="outline" className="text-xs">{score.toFixed(2)}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-1 font-normal">{note.content.slice(0, 100)}...</p>
                        </Button>
                      ))}
                    </div>
                  </ScrollArea>
                </PopoverContent>
              </Popover>
              <Button variant="ghost" size="sm" onClick={() => createNote('Untitled Note')}><Plus className="size-4 mr-2" /> New</Button>
              <Button variant="ghost" size="icon" onClick={() => setIsExportModalOpen(true)}><Download className="size-4" /></Button>
              <ThemeToggle className="relative top-0 right-0" />
              <Button variant="ghost" size="icon" onClick={() => setIsCabinetOpen(true)} className="text-primary hover:text-primary/80"><Sparkles className="size-4" /></Button>
            </header>
            <div className="flex-1 overflow-hidden border rounded-lg shadow-soft">
              <EditorPane />
            </div>
            <footer className="p-2 text-xs text-muted-foreground flex items-center justify-between mt-2">
              <div className="flex items-center gap-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild><Button variant="ghost" size="sm" onClick={syncToServer}><SyncIndicator /></Button></TooltipTrigger>
                    <TooltipContent><p>Last synced: {lastSynced ? new Date(lastSynced).toLocaleString() : 'Never'}</p></TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <span>Word Count: {wordCount}</span>
              </div>
              <div className="hidden md:block">
                <span>Built with ❤️ at Cloudflare</span>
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
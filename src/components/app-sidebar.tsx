import React, { useState, useMemo } from "react";
import { File, Star, Bot, Plus, Import, Settings, LifeBuoy, Search, GripVertical, FileText, BrainCircuit, Trash2 } from "lucide-react";
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNotes, useFavoriteNotes, useActiveNoteId, useNotebookActions, usePrompts, useSearchResults, useSearchTerm } from "@/lib/notebookService";
import { Note, SearchResult } from "@/types/notebook";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Textarea } from "./ui/textarea";
import { ScrollArea } from "./ui/scroll-area";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { toast } from "sonner";
import { Badge } from "./ui/badge";
const highlightMatches = (text: string, query: string) => {
    if (!query) return text;
    const regex = new RegExp(`(${query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return (
        <>
            {parts.map((part, i) =>
                regex.test(part) ? <mark key={i} className="bg-primary/20 px-0 rounded">{part}</mark> : part
            )}
        </>
    );
};
const SearchResultItem = ({ result }: { result: SearchResult }) => {
    const { setActiveNoteId } = useNotebookActions();
    const searchTerm = useSearchTerm();
    const { note, score } = result;
    const scoreCategory = score > 0.5 ? 'High' : score > 0.1 ? 'Medium' : 'Low';
    return (
        <Card className="cursor-pointer hover:bg-accent transition-colors" onClick={() => setActiveNoteId(note.id)}>
            <CardHeader className="p-2">
                <div className="flex justify-between items-start">
                    <span className="font-semibold text-sm">{highlightMatches(note.title, searchTerm)}</span>
                    <Badge variant={score > 0 ? "secondary" : "outline"} className="text-xs flex-shrink-0">{score > 0 ? scoreCategory : 'Match'}</Badge>
                </div>
                <div className="text-xs text-muted-foreground">Updated {new Date(note.updatedAt).toLocaleDateString()}</div>
            </CardHeader>
            <CardContent className="p-2 pt-0">
                <p className="text-xs text-muted-foreground line-clamp-2">{highlightMatches(note.content.slice(0, 150) + '...', searchTerm)}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                    {note.tags.slice(0,3).map(t => <Badge key={t} variant="outline" className="text-xs">{t}</Badge>)}
                </div>
            </CardContent>
        </Card>
    );
};
const SearchResultsView = ({ results }: { results: SearchResult[] }) => {
    const [sortBy, setSortBy] = useState<'relevance' | 'date'>('relevance');
    const searchTerm = useSearchTerm();
    const sortedResults = useMemo(() => {
        return [...results].sort((a, b) => {
            if (sortBy === 'date') {
                return b.note.updatedAt - a.note.updatedAt;
            }
            return b.score - a.score;
        });
    }, [results, sortBy]);
    if (searchTerm && sortedResults.length === 0) {
        return <div className="p-4 text-center text-xs text-muted-foreground">No matches for "{searchTerm}". Try broader terms.</div>;
    }
    return (
        <div className="flex flex-col h-full">
            <div className="flex gap-2 p-2 border-b">
                <Button size="sm" variant={sortBy === 'relevance' ? 'default' : 'outline'} onClick={() => setSortBy('relevance')} className="flex-1">Relevance</Button>
                <Button size="sm" variant={sortBy === 'date' ? 'default' : 'outline'} onClick={() => setSortBy('date')} className="flex-1">Date</Button>
            </div>
            <ScrollArea className="flex-1">
                <div className="space-y-2 p-2">
                    {sortedResults.map(result => <SearchResultItem key={result.note.id} result={result} />)}
                </div>
            </ScrollArea>
        </div>
    );
};
const SortableNoteItem = ({ note, isActive }: { note: Note, isActive: boolean }) => {
  const { setActiveNoteId, deleteNote, toggleFavorite, updateNote } = useNotebookActions();
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: note.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(note.title);
  const handleRename = () => {
    if (newName.trim() && newName !== note.title) {
      updateNote(note.id, { title: newName.trim() });
    }
    setIsRenaming(false);
  };
  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <Dialog open={isRenaming} onOpenChange={setIsRenaming}>
        <AlertDialog>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuItem className="relative group" onContextMenu={(e) => e.preventDefault()}>
                <SidebarMenuButton onClick={() => setActiveNoteId(note.id)} className={cn("w-full justify-start", isActive && "bg-accent text-accent-foreground")}>
                  <GripVertical {...listeners} className="size-4 mr-2 flex-shrink-0 text-muted-foreground cursor-grab group-hover:opacity-100 opacity-0" />
                  <File className="size-4 mr-2 flex-shrink-0" />
                  <span className="truncate flex-1">{note.title}</span>
                  {note.isFavorite && <Star className="size-3 ml-auto text-yellow-500" />}
                </SidebarMenuButton>
              </SidebarMenuItem>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setIsRenaming(true)}>Rename</DropdownMenuItem>
              <DropdownMenuItem onClick={() => toggleFavorite(note.id)}>{note.isFavorite ? 'Unfavorite' : 'Favorite'}</DropdownMenuItem>
              <AlertDialogTrigger asChild><DropdownMenuItem className="text-destructive">Delete</DropdownMenuItem></AlertDialogTrigger>
            </DropdownMenuContent>
          </DropdownMenu>
          <AlertDialogContent>
            <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete "{note.title}".</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => deleteNote(note.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <DialogContent>
          <DialogHeader><DialogTitle>Rename Note</DialogTitle></DialogHeader>
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleRename()} />
          <Button onClick={handleRename}>Save</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};
const SpecialNoteView = ({ note, icon }: { note: Note | undefined, icon: React.ReactNode }) => {
    const { setActiveNoteId } = useNotebookActions();
    if (!note) return null;
    return (
        <SidebarMenuItem>
            <SidebarMenuButton onClick={() => setActiveNoteId(note.id)}>
                {icon}
                <span className="truncate flex-1">{note.title}</span>
            </SidebarMenuButton>
        </SidebarMenuItem>
    );
};
const PromptEditor = () => {
    const prompts = usePrompts();
    const { addPrompt, updatePrompt, deletePrompt } = useNotebookActions();
    const [newPromptTitle, setNewPromptTitle] = useState('');
    const [newPromptContent, setNewPromptContent] = useState('');
    const handleAddPrompt = () => {
        if (!newPromptTitle.trim() || !newPromptContent.trim()) {
            toast.error("Prompt title and content cannot be empty.");
            return;
        }
        addPrompt(newPromptTitle, newPromptContent);
        setNewPromptTitle('');
        setNewPromptContent('');
        toast.success("Prompt added to library.");
    };
    const PromptItem = ({ prompt }: { prompt: Note }) => {
        const [title, setTitle] = useState(prompt.title);
        const [content, setContent] = useState(prompt.content);
        const handleSave = () => {
            if (title !== prompt.title || content !== prompt.content) {
                updatePrompt(prompt.id, { title, content });
                toast.success("Prompt updated.");
            }
        };
        return (
            <Card>
                <CardHeader className="p-2">
                    <Input value={title} onChange={e => setTitle(e.target.value)} onBlur={handleSave} className="font-semibold" />
                </CardHeader>
                <CardContent className="p-2">
                    <Textarea value={content} onChange={e => setContent(e.target.value)} onBlur={handleSave} rows={3} className="text-sm" />
                </CardContent>
                <CardFooter className="p-2 flex justify-end">
                    <AlertDialog>
                        <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="text-destructive"><Trash2 className="size-4" /></Button></AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader><AlertDialogTitle>Delete Prompt?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => deletePrompt(prompt.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </CardFooter>
            </Card>
        );
    };
    return (
        <div className="flex flex-col h-full">
            <Card className="mb-4">
                <CardHeader className="p-2"><CardTitle className="text-base">New Prompt</CardTitle></CardHeader>
                <CardContent className="p-2 space-y-2">
                    <Input placeholder="Prompt Title" value={newPromptTitle} onChange={e => setNewPromptTitle(e.target.value)} />
                    <Textarea placeholder="Prompt Content..." value={newPromptContent} onChange={e => setNewPromptContent(e.target.value)} rows={3} />
                </CardContent>
                <CardFooter className="p-2"><Button size="sm" className="w-full" onClick={handleAddPrompt}>Add to Library</Button></CardFooter>
            </Card>
            <ScrollArea className="flex-1"><div className="space-y-2">{prompts.map(p => <PromptItem key={p.id} prompt={p} />)}</div></ScrollArea>
        </div>
    );
};
export function AppSidebar(): JSX.Element {
  const allNotes = useNotes();
  const favoriteNotes = useFavoriteNotes();
  const activeNoteId = useActiveNoteId();
  const { createNote, importFiles, setSearchTerm, reorderNotes } = useNotebookActions();
  const searchResults = useSearchResults();
  const searchTerm = useSearchTerm();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      const oldIndex = allNotes.findIndex(n => n.id === active.id);
      const newIndex = allNotes.findIndex(n => n.id === over.id);
      const newOrder = arrayMove(allNotes, oldIndex, newIndex).map(n => n.id);
      reorderNotes(newOrder);
    }
  };
  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.md,.zip,.json';
    input.multiple = true;
    input.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files) importFiles(Array.from(files));
    };
    input.click();
  };
  const specialNotes = {
    'Agents.md': allNotes.find(n => n.title === 'Agents.md'),
    'Claude-Skills': allNotes.find(n => n.title === 'Claude-Skills'),
  };
  const regularNotes = allNotes.filter(n => !Object.values(specialNotes).some(sn => sn?.id === n.id));
  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1">
          <div className="h-6 w-6 rounded-md bg-gradient-to-br from-[#F38020] to-[#D14615]" />
          <span className="text-lg font-display font-bold">Orchid</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="p-0 flex flex-col">
        <div className="p-2 flex gap-2">
          <Button variant="outline" size="sm" className="flex-1" onClick={() => createNote("Untitled Note")}><Plus className="size-4 mr-2" /> Note</Button>
          <Button variant="outline" size="sm" onClick={handleImport}><Import className="size-4 mr-2" /> Import</Button>
        </div>
        <div className="px-2"><div className="relative"><Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" /><Input placeholder="Search notes..." className="pl-8" onChange={(e) => setSearchTerm(e.target.value)} /></div></div>
        <Tabs defaultValue="notes" className="w-full p-2 flex-1 flex flex-col">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="favorites">Favorites</TabsTrigger>
            <TabsTrigger value="prompts">Prompts</TabsTrigger>
          </TabsList>
          <TabsContent value="notes" className="mt-2 flex-1 overflow-y-auto">
            {searchTerm ? <SearchResultsView results={searchResults} /> : (
                <>
                    <SidebarMenu>
                        <SpecialNoteView note={specialNotes['Agents.md']} icon={<Bot className="size-4 mr-2" />} />
                        <SpecialNoteView note={specialNotes['Claude-Skills']} icon={<BrainCircuit className="size-4 mr-2" />} />
                    </SidebarMenu>
                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                      <SortableContext items={regularNotes.map(n => n.id)} strategy={verticalListSortingStrategy}>
                        <SidebarMenu>{regularNotes.map(note => <SortableNoteItem key={note.id} note={note} isActive={note.id === activeNoteId} />)}</SidebarMenu>
                      </SortableContext>
                    </DndContext>
                </>
            )}
          </TabsContent>
          <TabsContent value="favorites" className="mt-2 flex-1 overflow-y-auto">
            {searchTerm ? <SearchResultsView results={searchResults.filter(r => r.note.isFavorite)} /> : (
                <SidebarMenu>{favoriteNotes.length > 0 ? favoriteNotes.map(note => <SortableNoteItem key={note.id} note={note} isActive={note.id === activeNoteId} />) : <div className="p-4 text-center text-xs text-muted-foreground">No favorites yet.</div>}</SidebarMenu>
            )}
          </TabsContent>
          <TabsContent value="prompts" className="mt-2 flex-1 overflow-y-auto">
            {searchTerm ? <SearchResultsView results={searchResults.filter(r => r.note.id.startsWith('prompt-'))} /> : <PromptEditor />}
          </TabsContent>
        </Tabs>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem><SidebarMenuButton><Settings className="size-4 mr-2" /> Settings</SidebarMenuButton></SidebarMenuItem>
          <SidebarMenuItem><SidebarMenuButton><LifeBuoy className="size-4 mr-2" /> Support</SidebarMenuButton></SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
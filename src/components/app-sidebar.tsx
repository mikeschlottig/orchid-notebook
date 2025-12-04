import React, { useState, useMemo } from "react";
import { File, Star, Bot, Plus, Import, Settings, LifeBuoy, Search, GripVertical, Folder as FolderIcon, FolderOpen, BrainCircuit, Trash2, FolderPlus } from "lucide-react";
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNotes, useFavoriteNotes, useActiveNoteId, useNotebookActions, usePrompts, useSearchResults, useSearchTerm, useTree } from "@/lib/notebookService";
import { Note, SearchResult, VFSNode, Folder } from "@/types/notebook";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Textarea } from "./ui/textarea";
import { ScrollArea } from "./ui/scroll-area";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { toast } from "sonner";
import { Badge } from "./ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./ui/collapsible";
const highlightMatches = (text: string, query: string) => {
    if (!query) return text;
    const regex = new RegExp(`(${query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
    return <>{text.split(regex).map((part, i) => regex.test(part) ? <mark key={i} className="bg-primary/20 px-0 rounded">{part}</mark> : part)}</>;
};
const SearchResultItem = ({ result }: { result: SearchResult }) => {
    const { setActiveNoteId } = useNotebookActions();
    const searchTerm = useSearchTerm();
    const { note, score } = result;
    const scoreCategory = score > 0.5 ? 'High' : score > 0.1 ? 'Medium' : 'Low';
    return (
        <Card className="cursor-pointer hover:bg-accent transition-colors" onClick={() => setActiveNoteId(note.id)}>
            <CardHeader className="p-2"><div className="flex justify-between items-start"><span className="font-semibold text-sm">{highlightMatches(note.title, searchTerm)}</span><Badge variant={score > 0 ? "secondary" : "outline"} className="text-xs flex-shrink-0">{score > 0 ? scoreCategory : 'Match'}</Badge></div><div className="text-xs text-muted-foreground">Updated {new Date(note.updatedAt).toLocaleDateString()}</div></CardHeader>
            <CardContent className="p-2 pt-0"><p className="text-xs text-muted-foreground line-clamp-2">{highlightMatches(note.content.slice(0, 150) + '...', searchTerm)}</p></CardContent>
        </Card>
    );
};
const SearchResultsView = ({ results }: { results: SearchResult[] }) => {
    const [sortBy, setSortBy] = useState<'relevance' | 'date'>('relevance');
    const searchTerm = useSearchTerm();
    const sortedResults = useMemo(() => [...results].sort((a, b) => sortBy === 'date' ? b.note.updatedAt - a.note.updatedAt : b.score - a.score), [results, sortBy]);
    if (searchTerm && sortedResults.length === 0) return <div className="p-4 text-center text-xs text-muted-foreground">No matches for "{searchTerm}".</div>;
    return (
        <div className="flex flex-col h-full">
            <div className="flex gap-2 p-2 border-b"><Button size="sm" variant={sortBy === 'relevance' ? 'default' : 'outline'} onClick={() => setSortBy('relevance')} className="flex-1">Relevance</Button><Button size="sm" variant={sortBy === 'date' ? 'default' : 'outline'} onClick={() => setSortBy('date')} className="flex-1">Date</Button></div>
            <ScrollArea className="flex-1"><div className="space-y-2 p-2">{sortedResults.map(result => <SearchResultItem key={result.note.id} result={result} />)}</div></ScrollArea>
        </div>
    );
};
const TreeNode = ({ node }: { node: VFSNode }) => {
    const { setActiveNoteId, createNote, createFolder, moveNoteToFolder } = useNotebookActions();
    const activeNoteId = useActiveNoteId();
    const [isOpen, setIsOpen] = useState(true);
    if (node.type === 'folder') {
        return (
            <Collapsible open={isOpen} onOpenChange={setIsOpen} className="pl-2">
                <DropdownMenu><DropdownMenuTrigger asChild><CollapsibleTrigger className="w-full"><SidebarMenuItem className="font-semibold"><SidebarMenuButton className="w-full justify-start">{isOpen ? <FolderOpen className="size-4 mr-2" /> : <FolderIcon className="size-4 mr-2" />}<span className="truncate">{node.name}</span></SidebarMenuButton></SidebarMenuItem></CollapsibleTrigger></DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem onClick={() => createNote('Untitled', '', node.id)}>New Note</DropdownMenuItem><DropdownMenuItem onClick={() => createFolder('New Folder', node.id)}>New Subfolder</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
                <CollapsibleContent className="pl-2 border-l ml-2">{node.children?.map(child => <TreeNode key={child.id} node={child} />)}</CollapsibleContent>
            </Collapsible>
        );
    }
    return (
        <SidebarMenuItem><SidebarMenuButton onClick={() => setActiveNoteId(node.id)} className={cn("w-full justify-start", activeNoteId === node.id && "bg-accent text-accent-foreground")}><File className="size-4 mr-2 flex-shrink-0" /><span className="truncate flex-1">{node.title}</span>{node.isFavorite && <Star className="size-3 ml-auto text-yellow-500" />}</SidebarMenuButton></SidebarMenuItem>
    );
};
const PromptEditor = () => {
    const prompts = usePrompts();
    const { addPrompt, updatePrompt, deletePrompt } = useNotebookActions();
    const [newPromptTitle, setNewPromptTitle] = useState('');
    const [newPromptContent, setNewPromptContent] = useState('');
    const handleAddPrompt = () => {
        if (!newPromptTitle.trim() || !newPromptContent.trim()) { toast.error("Prompt title and content cannot be empty."); return; }
        addPrompt(newPromptTitle, newPromptContent);
        setNewPromptTitle(''); setNewPromptContent('');
        toast.success("Prompt added to library.");
    };
    return (
        <div className="flex flex-col h-full">
            <Card className="mb-4"><CardHeader className="p-2"><CardTitle className="text-base">New Prompt</CardTitle></CardHeader><CardContent className="p-2 space-y-2"><Input placeholder="Prompt Title" value={newPromptTitle} onChange={e => setNewPromptTitle(e.target.value)} /><Textarea placeholder="Prompt Content..." value={newPromptContent} onChange={e => setNewPromptContent(e.target.value)} rows={3} /></CardContent><CardFooter className="p-2"><Button size="sm" className="w-full" onClick={handleAddPrompt}>Add to Library</Button></CardFooter></Card>
            <ScrollArea className="flex-1"><div className="space-y-2">{prompts.map(p => <Card key={p.id}><CardHeader className="p-2"><Input defaultValue={p.title} onBlur={e => updatePrompt(p.id, { title: e.target.value })} className="font-semibold" /></CardHeader><CardContent className="p-2"><Textarea defaultValue={p.content} onBlur={e => updatePrompt(p.id, { content: e.target.value })} rows={3} className="text-sm" /></CardContent><CardFooter className="p-2 flex justify-end"><AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="text-destructive"><Trash2 className="size-4" /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete Prompt?</AlertDialogTitle></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => deletePrompt(p.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></CardFooter></Card>)}</div></ScrollArea>
        </div>
    );
};
export function AppSidebar(): JSX.Element {
  const { createNote, importFiles, setSearchTerm, createFolder } = useNotebookActions();
  const searchResults = useSearchResults();
  const searchTerm = useSearchTerm();
  const tree = useTree();
  const favoriteNotes = useFavoriteNotes();
  const activeNoteId = useActiveNoteId();
  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.md,.zip,.json'; input.multiple = true;
    input.onchange = (e) => { if ((e.target as HTMLInputElement).files) importFiles(Array.from((e.target as HTMLInputElement).files!)); };
    input.click();
  };
  return (
    <Sidebar>
      <SidebarHeader><div className="flex items-center gap-2 px-2 py-1"><div className="h-6 w-6 rounded-md bg-gradient-to-br from-[#F38020] to-[#D14615]" /><span className="text-lg font-display font-bold">Orchid</span></div></SidebarHeader>
      <SidebarContent className="p-0 flex flex-col">
        <div className="p-2 flex gap-2">
          <Button variant="outline" size="sm" className="flex-1" onClick={() => createNote("Untitled Note")}><Plus className="size-4 mr-2" /> Note</Button>
          <Button variant="outline" size="sm" className="flex-1" onClick={() => createFolder("New Folder")}><FolderPlus className="size-4 mr-2" /> Folder</Button>
          <Button variant="outline" size="sm" onClick={handleImport}><Import className="size-4 mr-2" /> Import</Button>
        </div>
        <div className="px-2"><div className="relative"><Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" /><Input placeholder="Search notes..." className="pl-8" onChange={(e) => setSearchTerm(e.target.value)} /></div></div>
        <Tabs defaultValue="notes" className="w-full p-2 flex-1 flex flex-col">
          <TabsList className="grid w-full grid-cols-3"><TabsTrigger value="notes">Notes</TabsTrigger><TabsTrigger value="favorites">Favorites</TabsTrigger><TabsTrigger value="prompts">Prompts</TabsTrigger></TabsList>
          <TabsContent value="notes" className="mt-2 flex-1 overflow-y-auto">
            {searchTerm ? <SearchResultsView results={searchResults} /> : <ScrollArea className="h-full"><SidebarMenu>{tree.map(node => <TreeNode key={node.id} node={node} />)}</SidebarMenu></ScrollArea>}
          </TabsContent>
          <TabsContent value="favorites" className="mt-2 flex-1 overflow-y-auto">
            <SidebarMenu>{favoriteNotes.length > 0 ? favoriteNotes.map(note => <TreeNode key={note.id} node={{...note, type: 'note'}} />) : <div className="p-4 text-center text-xs text-muted-foreground">No favorites yet.</div>}</SidebarMenu>
          </TabsContent>
          <TabsContent value="prompts" className="mt-2 flex-1 overflow-y-auto">{searchTerm ? <SearchResultsView results={searchResults.filter(r => r.note.id.startsWith('prompt-'))} /> : <PromptEditor />}</TabsContent>
        </Tabs>
      </SidebarContent>
      <SidebarFooter><SidebarMenu><SidebarMenuItem><SidebarMenuButton><Settings className="size-4 mr-2" /> Settings</SidebarMenuButton></SidebarMenuItem><SidebarMenuItem><SidebarMenuButton><LifeBuoy className="size-4 mr-2" /> Support</SidebarMenuButton></SidebarMenuItem></SidebarMenu></SidebarFooter>
    </Sidebar>
  );
}
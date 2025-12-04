import React, { useState } from "react";
import { File, Star, Bot, Code, Plus, Import, Settings, LifeBuoy, BookOpen, Search, Trash2, GripVertical, FileText, BrainCircuit } from "lucide-react";
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNotes, useFavoriteNotes, useActiveNoteId, useNotebookActions, usePrompts } from "@/lib/notebookService";
import { Note } from "@/types/notebook";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Textarea } from "./ui/textarea";
import { ScrollArea } from "./ui/scroll-area";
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
      <AlertDialog>
        <Dialog open={isRenaming} onOpenChange={setIsRenaming}>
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
          <DialogContent>
            <DialogHeader><DialogTitle>Rename Note</DialogTitle></DialogHeader>
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleRename()} />
            <Button onClick={handleRename}>Save</Button>
          </DialogContent>
        </Dialog>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete "{note.title}".</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => deleteNote(note.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
export function AppSidebar(): JSX.Element {
  const allNotes = useNotes();
  const favoriteNotes = useFavoriteNotes();
  const prompts = usePrompts();
  const activeNoteId = useActiveNoteId();
  const { createNote, importFiles, searchNotes, reorderNotes, addPrompt } = useNotebookActions();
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
    'Prompt-Library': allNotes.find(n => n.title === 'Prompt-Library'),
    'Favorite-Links': allNotes.find(n => n.title === 'Favorite-Links'),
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
        <div className="px-2"><div className="relative"><Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" /><Input placeholder="Search notes..." className="pl-8" onChange={(e) => searchNotes(e.target.value)} /></div></div>
        <Tabs defaultValue="notes" className="w-full p-2 flex-1 flex flex-col">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="favorites">Favorites</TabsTrigger>
            <TabsTrigger value="prompts">Prompts</TabsTrigger>
          </TabsList>
          <TabsContent value="notes" className="mt-2 flex-1 overflow-y-auto">
            <SidebarMenu>
                <SpecialNoteView note={specialNotes['Agents.md']} icon={<Bot className="size-4 mr-2" />} />
                <SpecialNoteView note={specialNotes['Claude-Skills']} icon={<BrainCircuit className="size-4 mr-2" />} />
                <SpecialNoteView note={specialNotes['Prompt-Library']} icon={<FileText className="size-4 mr-2" />} />
                <SpecialNoteView note={specialNotes['Favorite-Links']} icon={<Star className="size-4 mr-2" />} />
            </SidebarMenu>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={regularNotes.map(n => n.id)} strategy={verticalListSortingStrategy}>
                <SidebarMenu>{regularNotes.map(note => <SortableNoteItem key={note.id} note={note} isActive={note.id === activeNoteId} />)}</SidebarMenu>
              </SortableContext>
            </DndContext>
          </TabsContent>
          <TabsContent value="favorites" className="mt-2 flex-1 overflow-y-auto">
            <SidebarMenu>{favoriteNotes.length > 0 ? favoriteNotes.map(note => <SortableNoteItem key={note.id} note={note} isActive={note.id === activeNoteId} />) : <div className="p-4 text-center text-xs text-muted-foreground">No favorites yet.</div>}</SidebarMenu>
          </TabsContent>
          <TabsContent value="prompts" className="mt-2 flex-1 overflow-y-auto">
            <Button size="sm" className="w-full mb-2" onClick={() => addPrompt('New Prompt', '')}>Add Prompt</Button>
            <ScrollArea className="h-[calc(100%-2.5rem)]"><div className="space-y-2">{prompts.map(p => <div key={p.id} className="p-2 border rounded-md text-sm">{p.title}</div>)}</div></ScrollArea>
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
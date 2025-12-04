import React from "react";
import { File, Star, Bot, Code, Plus, Import, Settings, LifeBuoy, Book, Folder, Search, Trash2, Edit } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNotes, useFavoriteNotes, useActiveNoteId, useNotebookActions } from "@/lib/notebookService";
import { Note } from "@/types/notebook";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
const NoteItem = ({ note, isActive }: { note: Note, isActive: boolean }) => {
  const { setActiveNoteId, deleteNote, toggleFavorite } = useNotebookActions();
  return (
    <AlertDialog>
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <SidebarMenuItem className="relative group">
                    <SidebarMenuButton
                        onClick={() => setActiveNoteId(note.id)}
                        className={cn("w-full justify-start", isActive && "bg-accent text-accent-foreground")}
                        onContextMenu={(e) => e.preventDefault()}
                    >
                        <File className="size-4 mr-2 flex-shrink-0" />
                        <span className="truncate flex-1">{note.title}</span>
                        {note.isFavorite && <Star className="size-3 ml-auto text-yellow-500" />}
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
                <DropdownMenuItem onClick={() => toggleFavorite(note.id)}>
                    <Star className="size-4 mr-2" /> {note.isFavorite ? 'Unfavorite' : 'Favorite'}
                </DropdownMenuItem>
                <AlertDialogTrigger asChild>
                    <DropdownMenuItem className="text-destructive">
                        <Trash2 className="size-4 mr-2" /> Delete
                    </DropdownMenuItem>
                </AlertDialogTrigger>
            </DropdownMenuContent>
        </DropdownMenu>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete the note "{note.title}".
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => deleteNote(note.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
  );
};
export function AppSidebar(): JSX.Element {
  const allNotes = useNotes();
  const favoriteNotes = useFavoriteNotes();
  const activeNoteId = useActiveNoteId();
  const { createNote, importFiles, searchNotes } = useNotebookActions();
  const handleNewNote = () => {
    createNote("Untitled Note");
  };
  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.md';
    input.multiple = true;
    input.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files) {
        importFiles(Array.from(files));
      }
    };
    input.click();
  };
  const specialNotes = {
    'Agents.md': allNotes.find(n => n.title === 'Agents.md'),
    'Claude-Skills': allNotes.find(n => n.title === 'Claude-Skills'),
    'Prompt-Library': allNotes.find(n => n.title === 'Prompt-Library'),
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
          <Button variant="outline" size="sm" className="flex-1" onClick={handleNewNote}>
            <Plus className="size-4 mr-2" /> New Note
          </Button>
          <Button variant="outline" size="sm" onClick={handleImport}>
            <Import className="size-4 mr-2" /> Import
          </Button>
        </div>
        <div className="px-2">
            <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input placeholder="Search notes..." className="pl-8" onChange={(e) => searchNotes(e.target.value)} />
            </div>
        </div>
        <Tabs defaultValue="notes" className="w-full p-2 flex-1 flex flex-col">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="favorites">Favorites</TabsTrigger>
          </TabsList>
          <TabsContent value="notes" className="mt-2 flex-1 overflow-y-auto">
            <SidebarMenu>
              {specialNotes['Agents.md'] && (
                <NoteItem note={specialNotes['Agents.md']} isActive={specialNotes['Agents.md'].id === activeNoteId} />
              )}
              {specialNotes['Claude-Skills'] && (
                <NoteItem note={specialNotes['Claude-Skills']} isActive={specialNotes['Claude-Skills'].id === activeNoteId} />
              )}
              {specialNotes['Prompt-Library'] && (
                <NoteItem note={specialNotes['Prompt-Library']} isActive={specialNotes['Prompt-Library'].id === activeNoteId} />
              )}
              {regularNotes.map(note => <NoteItem key={note.id} note={note} isActive={note.id === activeNoteId} />)}
            </SidebarMenu>
          </TabsContent>
          <TabsContent value="favorites" className="mt-2 flex-1 overflow-y-auto">
            <SidebarMenu>
              {favoriteNotes.length > 0 ? (
                favoriteNotes.map(note => <NoteItem key={note.id} note={note} isActive={note.id === activeNoteId} />)
              ) : (
                <div className="p-4 text-center text-xs text-muted-foreground">No favorite notes yet.</div>
              )}
            </SidebarMenu>
          </TabsContent>
        </Tabs>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton><Settings className="size-4 mr-2" /> Settings</SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton><LifeBuoy className="size-4 mr-2" /> Support</SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
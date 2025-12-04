import React from "react";
import { File, Star, Bot, Code, Plus, Import, Settings, LifeBuoy, Book, Folder } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNotes, useFavoriteNotes, useActiveNoteId, useNotebookActions } from "@/lib/notebookService";
import { Note } from "@/types/notebook";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
const NoteItem = ({ note, isActive }: { note: Note, isActive: boolean }) => {
  const { setActiveNoteId } = useNotebookActions();
  return (
    <SidebarMenuItem className="relative">
      <SidebarMenuButton
        onClick={() => setActiveNoteId(note.id)}
        className={cn("w-full justify-start", isActive && "bg-accent text-accent-foreground")}
      >
        <File className="size-4 mr-2" />
        <span className="truncate flex-1">{note.title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};
export function AppSidebar(): JSX.Element {
  const allNotes = useNotes();
  const favoriteNotes = useFavoriteNotes();
  const activeNoteId = useActiveNoteId();
  const { createNote, importFiles } = useNotebookActions();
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
  };
  const regularNotes = allNotes.filter(n => n.title !== 'Agents.md' && n.title !== 'Claude-Skills');
  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1">
          <div className="h-6 w-6 rounded-md bg-gradient-to-br from-[#F38020] to-[#D14615]" />
          <span className="text-lg font-display font-bold">Orchid</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="p-0">
        <div className="p-2 flex gap-2">
          <Button variant="outline" size="sm" className="flex-1" onClick={handleNewNote}>
            <Plus className="size-4 mr-2" /> New Note
          </Button>
          <Button variant="outline" size="sm" onClick={handleImport}>
            <Import className="size-4 mr-2" /> Import
          </Button>
        </div>
        <Tabs defaultValue="notes" className="w-full p-2">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="favorites">Favorites</TabsTrigger>
          </TabsList>
          <TabsContent value="notes" className="mt-2">
            <SidebarMenu>
              {specialNotes['Agents.md'] && (
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={() => setActiveNoteId(specialNotes['Agents.md']!.id)} className={cn(activeNoteId === specialNotes['Agents.md']!.id && "bg-accent text-accent-foreground")}>
                    <Bot className="size-4 mr-2" /> Agents.md
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              {specialNotes['Claude-Skills'] && (
                <SidebarMenuItem>
                  <SidebarMenuButton onClick={() => setActiveNoteId(specialNotes['Claude-Skills']!.id)} className={cn(activeNoteId === specialNotes['Claude-Skills']!.id && "bg-accent text-accent-foreground")}>
                    <Code className="size-4 mr-2" /> Claude-Skills
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              {regularNotes.map(note => <NoteItem key={note.id} note={note} isActive={note.id === activeNoteId} />)}
            </SidebarMenu>
          </TabsContent>
          <TabsContent value="favorites" className="mt-2">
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
import React, { useState, useEffect, useMemo, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion } from 'framer-motion';
import { Textarea } from '@/components/ui/textarea';
import { useActiveNote, useNotebookActions, useNotes } from '@/lib/notebookService';
import { useDebounce } from 'react-use';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Eye } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
export function EditorPane() {
  const activeNote = useActiveNote();
  const allNotes = useNotes();
  const { updateNote, computeBacklinks, setActiveNoteId, computeGraph } = useNotebookActions();
  const [content, setContent] = useState(activeNote?.content || '');
  const [title, setTitle] = useState(activeNote?.title || '');
  const [isSaving, setIsSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const graphRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (activeNote) {
      setContent(activeNote.content);
      setTitle(activeNote.title);
    } else {
      setContent('');
      setTitle('');
    }
  }, [activeNote]);
  useDebounce(() => {
    if (activeNote && (content !== activeNote.content || title !== activeNote.title)) {
      setIsSaving(true);
      updateNote(activeNote.id, { content, title });
      setTimeout(() => setIsSaving(false), 500);
    }
  }, 1000, [content, title, activeNote]);
  const { outgoingLinks, incomingLinks } = useMemo(() => {
    if (!activeNote) return { outgoingLinks: [], incomingLinks: [] };
    const out = computeBacklinks(activeNote.content);
    const inc = allNotes.filter(note => note.id !== activeNote.id && computeBacklinks(note.content).includes(activeNote.title));
    return { outgoingLinks: out, incomingLinks: inc };
  }, [activeNote, allNotes, computeBacklinks]);
  useEffect(() => {
    if (!graphRef.current || !activeNote) return;
    const canvas = graphRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { nodes, links } = computeGraph(activeNote.id);
    // Simple drawing logic
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = document.documentElement.classList.contains('dark') ? 'white' : 'black';
    ctx.strokeStyle = document.documentElement.classList.contains('dark') ? '#555' : '#ccc';
    const nodePositions = new Map();
    nodes.forEach((node, i) => {
        const angle = (i / nodes.length) * 2 * Math.PI;
        const x = canvas.width / 2 + (canvas.width / 3) * Math.cos(angle);
        const y = canvas.height / 2 + (canvas.height / 3) * Math.sin(angle);
        nodePositions.set(node.id, { x, y });
    });
    links.forEach(link => {
        const sourcePos = nodePositions.get(link.source);
        const targetPos = nodePositions.get(link.target);
        if (sourcePos && targetPos) {
            ctx.beginPath();
            ctx.moveTo(sourcePos.x, sourcePos.y);
            ctx.lineTo(targetPos.x, targetPos.y);
            ctx.stroke();
        }
    });
    nodes.forEach(node => {
        const pos = nodePositions.get(node.id);
        if (pos) {
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, 5, 0, 2 * Math.PI);
            ctx.fill();
            ctx.fillText(node.title, pos.x + 10, pos.y + 5);
        }
    });
  }, [activeNote, computeGraph, allNotes]);
  if (!activeNote) {
    return <div className="flex-1 flex items-center justify-center text-muted-foreground"><p>Select a note or create a new one.</p></div>;
  }
  return (
    <div className="flex-1 flex flex-col h-full bg-background">
      <div className="p-2 border-b flex items-center justify-between gap-2">
        <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="text-2xl font-bold font-display bg-transparent focus:outline-none w-full" placeholder="Untitled Note" />
        <div className="flex items-center gap-2">{isSaving && <Badge variant="secondary" className="animate-pulse">Saving...</Badge>}<Button variant="ghost" size="icon" onClick={() => setPreviewMode(!previewMode)} aria-label="Toggle preview"><Eye className="size-4" /></Button></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 flex-1 overflow-hidden">
        {!previewMode && <Textarea value={content} onChange={(e) => setContent(e.target.value)} className="h-full w-full resize-none border-0 rounded-none p-6 text-lg focus-visible:ring-0 font-mono" placeholder="Start writing..." />}
        <div className={`h-full overflow-y-auto border-l bg-secondary/20 ${previewMode ? 'col-span-2 md:col-span-2' : 'hidden md:block'}`}>
          <div className="prose dark:prose-invert max-w-none p-6"><ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown></div>
        </div>
      </div>
      <div className="border-t p-2 grid grid-cols-1 lg:grid-cols-2 gap-2">
        <Card>
            <CardHeader className="p-2"><CardTitle className="text-sm">Backlinks</CardTitle></CardHeader>
            <CardContent className="p-2 grid grid-cols-2 gap-2">
                <div><h4 className="text-xs font-semibold mb-1">Outgoing ({outgoingLinks.length})</h4><ScrollArea className="h-20"><div className="flex flex-wrap gap-1">{outgoingLinks.map(link => <Badge key={link} variant="outline">{link}</Badge>)}</div></ScrollArea></div>
                <div><h4 className="text-xs font-semibold mb-1">Incoming ({incomingLinks.length})</h4><ScrollArea className="h-20"><div className="flex flex-wrap gap-1">{incomingLinks.map(note => <Badge key={note.id} variant="secondary" role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && setActiveNoteId(note.id)} className="cursor-pointer" onClick={() => setActiveNoteId(note.id)}>{note.title}</Badge>)}</div></ScrollArea></div>
            </CardContent>
        </Card>
        <Card>
            <CardHeader className="p-2"><CardTitle className="text-sm">Graph View</CardTitle></CardHeader>
            <CardContent className="h-28 relative p-0"><motion.canvas ref={graphRef} className="w-full h-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} width="300" height="112" />{!activeNote && <Skeleton className="h-full" />}</CardContent>
        </Card>
      </div>
    </div>
  );
}
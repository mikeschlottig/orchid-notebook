import React, { useState, useEffect, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Textarea } from '@/components/ui/textarea';
import { useActiveNote, useNotebookActions, useNotes } from '@/lib/notebookService';
import { useDebounce } from 'react-use';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Bold, Italic, Link, Eye, Code } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
export function EditorPane() {
  const activeNote = useActiveNote();
  const allNotes = useNotes();
  const { updateNote, computeBacklinks, setActiveNoteId } = useNotebookActions();
  const [content, setContent] = useState(activeNote?.content || '');
  const [title, setTitle] = useState(activeNote?.title || '');
  const [isSaving, setIsSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  useEffect(() => {
    if (activeNote) {
      setContent(activeNote.content);
      setTitle(activeNote.title);
    } else {
      setContent('');
      setTitle('');
    }
  }, [activeNote]);
  useDebounce(
    () => {
      if (activeNote && (content !== activeNote.content || title !== activeNote.title)) {
        setIsSaving(true);
        updateNote(activeNote.id, { content, title });
        setTimeout(() => setIsSaving(false), 500);
      }
    },
    1000,
    [content, title, activeNote]
  );
  const outgoingLinks = useMemo(() => {
    if (!activeNote) return [];
    return computeBacklinks(activeNote.content);
  }, [activeNote, computeBacklinks]);
  const incomingLinks = useMemo(() => {
    if (!activeNote) return [];
    return allNotes.filter(note => 
      note.id !== activeNote.id && computeBacklinks(note.content).includes(activeNote.title)
    );
  }, [activeNote, allNotes, computeBacklinks]);
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
  };
  const memoizedMarkdown = useMemo(() => {
    return (
      <div className="prose dark:prose-invert max-w-none p-6">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({node, ...props}) => <h1 className="text-4xl font-bold font-display" {...props} />,
            h2: ({node, ...props}) => <h2 className="text-3xl font-semibold font-display border-b pb-2" {...props} />,
            p: ({node, ...props}) => <p className="text-lg leading-relaxed" {...props} />,
            code({node, inline, className, children, ...props}) {
              const match = /language-(\w+)/.exec(className || '')
              return !inline && match ? (
                <div className="my-4 rounded-md overflow-hidden bg-muted">
                  <pre className="p-4 overflow-x-auto"><code className={className} {...props}>{children}</code></pre>
                </div>
              ) : (
                <code className="bg-muted text-muted-foreground rounded-md px-1.5 py-0.5 font-mono" {...props}>
                  {children}
                </code>
              )
            }
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    );
  }, [content]);
  if (!activeNote) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        <p>Select a note to start editing, or create a new one.</p>
      </div>
    );
  }
  return (
    <div className="flex-1 flex flex-col h-full bg-background">
      <div className="p-2 border-b flex items-center justify-between gap-2">
        <input
          type="text"
          value={title}
          onChange={handleTitleChange}
          className="text-2xl font-bold font-display bg-transparent focus:outline-none w-full"
          placeholder="Untitled Note"
        />
        <div className="flex items-center gap-2">
            {isSaving && <Badge variant="secondary" className="animate-pulse">Saving...</Badge>}
            <Button variant="ghost" size="icon" onClick={() => setPreviewMode(!previewMode)}>
                <Eye className="size-4" />
            </Button>
        </div>
      </div>
      <div className="grid md:grid-cols-2 flex-1 overflow-hidden">
        {!previewMode && (
            <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="h-full w-full resize-none border-0 rounded-none p-6 text-lg focus-visible:ring-0 font-mono"
            placeholder="Start writing your note here..."
            />
        )}
        <div className={`h-full overflow-y-auto border-l bg-secondary/20 ${previewMode ? 'col-span-2' : 'hidden md:block'}`}>
          {memoizedMarkdown}
        </div>
      </div>
      <div className="border-t p-2">
        <Card>
            <CardHeader className="p-2">
                <CardTitle className="text-sm">Backlinks</CardTitle>
            </CardHeader>
            <CardContent className="p-2 grid grid-cols-2 gap-2">
                <div>
                    <h4 className="text-xs font-semibold mb-1">Outgoing Links ({outgoingLinks.length})</h4>
                    <ScrollArea className="h-20">
                        <div className="flex flex-wrap gap-1">
                            {outgoingLinks.map(link => <Badge key={link} variant="outline">{link}</Badge>)}
                        </div>
                    </ScrollArea>
                </div>
                <div>
                    <h4 className="text-xs font-semibold mb-1">Incoming Links ({incomingLinks.length})</h4>
                    <ScrollArea className="h-20">
                        <div className="flex flex-wrap gap-1">
                            {incomingLinks.map(note => <Badge key={note.id} variant="secondary" className="cursor-pointer" onClick={() => setActiveNoteId(note.id)}>{note.title}</Badge>)}
                        </div>
                    </ScrollArea>
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
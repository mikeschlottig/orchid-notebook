import React, { useState, useEffect, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Textarea } from '@/components/ui/textarea';
import { useActiveNote, useNotebookActions } from '@/lib/notebookService';
import { useDebounce } from 'react-use';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from './ui/badge';
export function EditorPane() {
  const activeNote = useActiveNote();
  const { updateNote } = useNotebookActions();
  const [content, setContent] = useState(activeNote?.content || '');
  const [title, setTitle] = useState(activeNote?.title || '');
  const [isSaving, setIsSaving] = useState(false);
  useEffect(() => {
    if (activeNote) {
      setContent(activeNote.content);
      setTitle(activeNote.title);
    } else {
      setContent('');
      setTitle('');
    }
  }, [activeNote]);
  const [, cancel] = useDebounce(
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
  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
  };
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
  };
  const memoizedMarkdown = useMemo(() => {
    return (
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        className="prose dark:prose-invert max-w-none p-6"
        components={{
          h1: ({node, ...props}) => <h1 className="text-4xl font-bold font-display" {...props} />,
          h2: ({node, ...props}) => <h2 className="text-3xl font-semibold font-display border-b pb-2" {...props} />,
          p: ({node, ...props}) => <p className="text-lg leading-relaxed" {...props} />,
          code({node, inline, className, children, ...props}) {
            const match = /language-(\w+)/.exec(className || '')
            return !inline && match ? (
              <div className="my-4 rounded-md overflow-hidden">
                <pre className="bg-muted p-4 rounded-md overflow-x-auto"><code className={className} {...props}>{children}</code></pre>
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
    <div className="flex-1 flex flex-col h-full">
      <div className="p-4 border-b flex items-center justify-between">
        <input
          type="text"
          value={title}
          onChange={handleTitleChange}
          className="text-2xl font-bold font-display bg-transparent focus:outline-none w-full"
          placeholder="Untitled Note"
        />
        {isSaving && <Badge variant="secondary" className="animate-pulse">Saving...</Badge>}
      </div>
      <div className="grid md:grid-cols-2 flex-1 overflow-hidden">
        <Textarea
          value={content}
          onChange={handleContentChange}
          className="h-full w-full resize-none border-0 rounded-none p-6 text-lg focus-visible:ring-0"
          placeholder="Start writing your note here..."
        />
        <div className="h-full overflow-y-auto border-l bg-secondary/20 hidden md:block">
          {memoizedMarkdown}
        </div>
      </div>
    </div>
  );
}
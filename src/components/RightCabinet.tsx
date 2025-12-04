import React, { useState, useMemo, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bot, Sparkles, Send, PlusSquare, Trash2, FileText, Save } from 'lucide-react';
import { motion } from 'framer-motion';
import { useActiveNote, useNotes, useNotebookActions, usePrompts } from '@/lib/notebookService';
import { askAssistant, buildContext, estimateTokens, exportTranscript } from '@/lib/chatAdapter';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { MODELS } from '@/lib/chat';
import { Badge } from './ui/badge';
import { Label } from './ui/label';
import { Checkbox } from './ui/checkbox';
import { Slider } from './ui/slider';
import { AssistantContextConfig } from '@/types/notebook';
import { useForm, Controller } from 'react-hook-form';
import { saveAs } from 'file-saver';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { useHotkeys } from 'react-hotkeys-hook';
import { toast } from 'sonner';
interface RightCabinetProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}
export function RightCabinet({ isOpen, onOpenChange }: RightCabinetProps) {
  const [prompt, setPrompt] = useState('');
  const [conversation, setConversation] = useState<{ role: 'user' | 'assistant', content: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState('');
  const [model, setModel] = useState(MODELS[0].id);
  const activeNote = useActiveNote();
  const allNotes = useNotes();
  const prompts = usePrompts();
  const { updateNote, addPrompt } = useNotebookActions();
  const { control, watch } = useForm<AssistantContextConfig>({
    defaultValues: { includeLinkedNotes: true, includeVault: false, maxTokens: 4000 }
  });
  const contextConfig = watch();
  const context = useMemo(() => buildContext(activeNote, allNotes, contextConfig), [activeNote, allNotes, contextConfig]);
  const tokenCount = useMemo(() => estimateTokens(context), [context]);
  const handleSend = async () => {
    if (!prompt.trim()) return;
    const userPrompt = prompt;
    setPrompt('');
    setIsLoading(true);
    setConversation(prev => [...prev, { role: 'user', content: userPrompt }]);
    let fullResponse = '';
    setStreamingMessage('');
    try {
      await askAssistant(userPrompt, context, model, (chunk) => {
        fullResponse += chunk;
        setStreamingMessage(prev => prev + chunk);
      });
    } catch (error) {
      console.error("AI Assistant Error:", error);
      fullResponse = "Sorry, I encountered an error.";
    } finally {
      setConversation(prev => [...prev, { role: 'assistant', content: fullResponse }]);
      setStreamingMessage('');
      setIsLoading(false);
    }
  };
  useHotkeys('meta+enter', handleSend, { enableOnFormTags: true });
  const lastResponse = conversation.filter(m => m.role === 'assistant').pop();
  const handleInsert = () => {
    if (!activeNote || !lastResponse) return;
    const contentToInsert = `\n\n---\n*AI Assistant Response:*\n${lastResponse.content}\n`;
    updateNote(activeNote.id, { content: activeNote.content + contentToInsert });
    toast.success("Response inserted into note.");
  };
  const handleExport = (format: 'md' | 'json') => {
    const { md, json } = exportTranscript(conversation);
    const blob = new Blob([format === 'md' ? md : json], { type: format === 'md' ? 'text/markdown' : 'application/json' });
    saveAs(blob, `Orchid-Transcript-${new Date().toISOString()}.${format}`);
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      handleSend();
    }
  };
  const handleSavePrompt = () => {
    if (!prompt.trim()) return;
    addPrompt(prompt.slice(0, 30) + '...', prompt);
    toast.success("Prompt saved to library.");
  };
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="w-[90vw] sm:w-[440px] md:w-[540px] flex flex-col">
        <SheetHeader><SheetTitle className="flex items-center gap-2 text-2xl font-display"><Sparkles className="text-primary" />AI Assistant</SheetTitle><SheetDescription>Your context-aware assistant.</SheetDescription></SheetHeader>
        <div className="p-4 border-y my-4">
            <div className="flex justify-between items-center mb-2">
                <h3 className="text-sm font-medium">Context Configuration</h3>
                <Badge variant="outline">~{tokenCount} tokens</Badge>
            </div>
            <div className="space-y-3">
                <div className="flex items-center space-x-2"><Controller name="includeLinkedNotes" control={control} render={({ field }) => <Checkbox id="includeLinked" checked={field.value} onCheckedChange={field.onChange} />} /><Label htmlFor="includeLinked">Include linked notes</Label></div>
                <div className="flex items-center space-x-2"><Controller name="includeVault" control={control} render={({ field }) => <Checkbox id="includeVault" checked={field.value} onCheckedChange={field.onChange} />} /><Label htmlFor="includeVault">Include entire vault</Label></div>
                <div><Label>Max Tokens: {contextConfig.maxTokens}</Label><Controller name="maxTokens" control={control} render={({ field }) => <Slider value={[field.value]} onValueChange={(v) => field.onChange(v[0])} min={1000} max={8000} step={500} />} /></div>
            </div>
        </div>
        <div className="flex-1 overflow-hidden flex flex-col">
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-4">
              {conversation.map((msg, index) => (<motion.div key={index} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[80%] p-3 rounded-lg ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}><p className="whitespace-pre-wrap">{msg.content}</p></div></motion.div>))}
              {streamingMessage && (<div className="flex justify-start"><div className="bg-muted p-3 rounded-lg max-w-[80%]"><p className="whitespace-pre-wrap">{streamingMessage}<span className="animate-pulse">|</span></p></div></div>)}
              {conversation.length === 0 && !isLoading && (<div className="text-center text-muted-foreground py-8"><Bot className="w-12 h-12 mx-auto mb-4 opacity-50" /><p>Ask me anything about your notes.</p></div>)}
            </div>
          </ScrollArea>
        </div>
        <SheetFooter className="flex flex-col gap-2 pt-2">
          <div className="flex items-center gap-2">
            <Select value={model} onValueChange={setModel}><SelectTrigger className="flex-1"><SelectValue /></SelectTrigger><SelectContent>{MODELS.map((m) => (<SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>))}</SelectContent></Select>
            <Button variant="outline" size="icon" onClick={handleInsert} title="Insert into note" disabled={!lastResponse}><PlusSquare className="size-4" /></Button>
            <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" title="Export Transcript" disabled={conversation.length === 0}><FileText className="size-4" /></Button></DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem onClick={() => handleExport('md')}>as Markdown</DropdownMenuItem><DropdownMenuItem onClick={() => handleExport('json')}>as JSON</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
            <Button variant="outline" size="icon" onClick={() => setConversation([])} title="Clear conversation"><Trash2 className="size-4" /></Button>
          </div>
          <div className="flex gap-2 items-end">
            <div className="relative flex-1">
                <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={handleKeyDown} placeholder="Ask the assistant... (Cmd+Enter to send)" className="flex-1 min-h-[42px] max-h-32 resize-none pr-24" rows={1} disabled={isLoading} />
                <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-auto w-auto p-1" onClick={handleSavePrompt} disabled={!prompt.trim()}><Save className="size-3" /></Button>
                  <Select onValueChange={(value) => setPrompt(prompts.find(p => p.id === value)?.content || '')}><SelectTrigger className="w-auto h-auto p-1 text-xs">Presets</SelectTrigger><SelectContent>{prompts.map(p => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}</SelectContent></Select>
                </div>
            </div>
            <Button onClick={handleSend} disabled={isLoading || !prompt.trim()}><Send className="w-4 h-4" /></Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
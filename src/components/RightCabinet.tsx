import React, { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bot, Sparkles, Send, Copy, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useActiveNote, useNotes } from '@/lib/notebookService';
import { askAssistant, buildContext } from '@/lib/chatAdapter';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { MODELS } from '@/lib/chat';
import { Badge } from './ui/badge';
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
  const handleSend = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    setConversation(prev => [...prev, { role: 'user', content: prompt }]);
    setStreamingMessage('');
    const context = buildContext(activeNote, [], false, allNotes);
    try {
      await askAssistant(prompt, context, model, (chunk) => {
        setStreamingMessage(prev => prev + chunk);
      });
    } catch (error) {
      console.error("AI Assistant Error:", error);
      setStreamingMessage("Sorry, I encountered an error.");
    } finally {
      setConversation(prev => [...prev, { role: 'assistant', content: streamingMessage }]);
      setStreamingMessage('');
      setIsLoading(false);
      setPrompt('');
    }
  };
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="w-[440px] sm:w-[540px] flex flex-col">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 text-2xl font-display">
            <Sparkles className="text-primary" />
            AI Assistant
          </SheetTitle>
          <SheetDescription>
            Your context-aware assistant. Ask questions about your notes or generate content.
          </SheetDescription>
          <div className="text-xs text-muted-foreground p-2 bg-muted rounded-md flex items-center gap-2">
            <AlertTriangle className="size-4" />
            <span>AI requests are rate-limited. Quotas may apply.</span>
          </div>
        </SheetHeader>
        <div className="flex-1 overflow-hidden flex flex-col">
          <ScrollArea className="flex-1 p-4 -mx-4">
            <div className="space-y-4">
              {conversation.map((msg, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[80%] p-3 rounded-lg ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </motion.div>
              ))}
              {streamingMessage && (
                <div className="flex justify-start">
                  <div className="bg-muted p-3 rounded-lg max-w-[80%]">
                    <p className="whitespace-pre-wrap">{streamingMessage}<span className="animate-pulse">|</span></p>
                  </div>
                </div>
              )}
              {conversation.length === 0 && !isLoading && (
                 <div className="text-center text-muted-foreground py-8">
                    <Bot className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>I can read your current note. Try asking:</p>
                    <div className="flex flex-wrap justify-center gap-2 mt-4">
                        <Badge variant="secondary">Summarize this note</Badge>
                        <Badge variant="secondary">Check for typos</Badge>
                        <Badge variant="secondary">Generate a title</Badge>
                    </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
        <SheetFooter className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Select value={model} onValueChange={setModel}>
              <SelectTrigger className="flex-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MODELS.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" onClick={() => navigator.clipboard.writeText(conversation.map(m => `${m.role}: ${m.content}`).join('\n\n'))}>
              <Copy className="size-4" />
            </Button>
          </div>
          <div className="flex gap-2 items-end">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask the assistant..."
              className="flex-1 min-h-[42px] max-h-32 resize-none"
              rows={1}
              disabled={isLoading}
            />
            <Button onClick={handleSend} disabled={isLoading || !prompt.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
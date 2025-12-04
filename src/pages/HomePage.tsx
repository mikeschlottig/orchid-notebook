import React, { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { EditorPane } from '@/components/EditorPane';
import { RightCabinet } from '@/components/RightCabinet';
import { Button } from '@/components/ui/button';
import { Sparkles, AlertTriangle } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
export function HomePage() {
  const [isCabinetOpen, setIsCabinetOpen] = useState(false);
  return (
    <AppLayout container={false} className="h-screen overflow-hidden p-0">
      <ThemeToggle className="absolute top-2 right-16 z-50" />
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsCabinetOpen(true)}
        className="absolute top-2 right-2 z-50 text-primary hover:text-primary/80"
      >
        <Sparkles />
      </Button>
      <main className="h-full pt-12 md:pt-0">
        <ResizablePanelGroup direction="horizontal" className="h-full w-full">
          <ResizablePanel defaultSize={25} minSize={15} className="hidden md:block">
            {/* The AppSidebar is rendered by AppLayout, this space is conceptually for it */}
          </ResizablePanel>
          <ResizableHandle withHandle className="hidden md:flex" />
          <ResizablePanel defaultSize={75}>
            <EditorPane />
          </ResizablePanel>
        </ResizablePanelGroup>
      </main>
      <RightCabinet isOpen={isCabinetOpen} onOpenChange={setIsCabinetOpen} />
      <footer className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-sm border-t p-2 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-xs text-muted-foreground flex items-center justify-center gap-2">
          <AlertTriangle className="size-3" />
          <span>AI requests are rate-limited — quota may apply across apps. Built with ❤️ at Cloudflare.</span>
        </div>
      </footer>
      <Toaster />
    </AppLayout>
  );
}
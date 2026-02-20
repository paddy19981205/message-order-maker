import { ChevronDown, RotateCcw, Download, Share2, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MobileBottomBarProps {
  pendingCount: number;
  onScrollToNextPending: () => void;
  onReset: () => void;
  onExportAll: () => void;
  onScrollToTop: () => void;
}

export function MobileBottomBar({
  pendingCount,
  onScrollToNextPending,
  onReset,
  onExportAll,
  onScrollToTop,
}: MobileBottomBarProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 sm:hidden border-t-2 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="flex items-center justify-around py-2 px-2 gap-1">
        <Button
          variant="ghost"
          size="sm"
          className="flex-1 flex-col h-auto py-1.5 gap-0.5 text-xs"
          onClick={onScrollToNextPending}
          disabled={pendingCount === 0}
        >
          <ChevronDown className="h-4 w-4" />
          <span>待處理 ({pendingCount})</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="flex-1 flex-col h-auto py-1.5 gap-0.5 text-xs"
          onClick={onExportAll}
        >
          <Download className="h-4 w-4" />
          <span>匯出</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="flex-1 flex-col h-auto py-1.5 gap-0.5 text-xs"
          onClick={onScrollToTop}
        >
          <ArrowUp className="h-4 w-4" />
          <span>回頂部</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="flex-1 flex-col h-auto py-1.5 gap-0.5 text-xs text-destructive"
          onClick={onReset}
        >
          <RotateCcw className="h-4 w-4" />
          <span>重置</span>
        </Button>
      </div>
    </div>
  );
}

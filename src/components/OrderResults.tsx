import { useState, useEffect, useRef } from "react";
import { CustomerOrder, formatCurrency } from "@/lib/orderParser";
import { CustomerCard } from "./CustomerCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, RotateCcw, ChevronDown, Calendar, Share2, Link, Unlink, FileWarning, Search, X, ArrowUp, Bot } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { MobileBottomBar } from "./MobileBottomBar";
import { CustomerStatus, STATUS_OPTIONS } from "@/lib/orderStorage";
import { generateShareToken, removeShareToken, getShareUrl } from "@/lib/orderSharing";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface OrderResultsProps {
  customers: CustomerOrder[];
  onReset: () => void;
  sessionId?: string | null;
  onStatusChange?: (account: string, status: CustomerStatus) => void;
  initialStatuses?: Map<string, CustomerStatus>;
  dateRange?: string | null;
}

export function OrderResults({ 
  customers, 
  onReset, 
  sessionId, 
  onStatusChange,
  initialStatuses = new Map(),
  dateRange
}: OrderResultsProps) {
  const [statuses, setStatuses] = useState<Map<string, CustomerStatus>>(initialStatuses);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<CustomerStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState("");
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [automationMode, setAutomationMode] = useState(false);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  
  useEffect(() => {
    setStatuses(initialStatuses);
  }, [initialStatuses]);

  const scrollToNextPending = () => {
    const pendingCustomers = customers.filter(
      c => (statuses.get(c.account) || 'pending') === 'pending'
    );
    
    if (pendingCustomers.length === 0) {
      toast.info('所有客戶都已處理完成！');
      return;
    }
    
    const firstPending = pendingCustomers[0];
    const cardElement = cardRefs.current.get(firstPending.account);
    
    if (cardElement) {
      cardElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast.success(`跳至 ${firstPending.account}（剩餘 ${pendingCustomers.length} 位待處理）`);
    }
  };

  const handleCopyComplete = (currentAccount: string) => {
    // 使用新的 statuses（剛處理的會被標記為 notified）
    const remainingPending = customers.filter(
      c => c.account !== currentAccount && 
           (statuses.get(c.account) || 'pending') === 'pending'
    );
    
    if (remainingPending.length === 0) {
      toast.success('🎉 所有客戶都已通知完成！', { duration: 3000 });
      return;
    }
    
    const nextPending = remainingPending[0];
    const cardElement = cardRefs.current.get(nextPending.account);
    
    if (cardElement) {
      setTimeout(() => {
        cardElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        toast.success(`已複製！跳至 ${nextPending.account}（剩餘 ${remainingPending.length} 位）`, { duration: 1500 });
      }, 200);
    }
  };

  const totalAmount = customers.reduce((sum, c) => sum + c.total, 0);
  const totalItems = customers.reduce((sum, c) => sum + c.items.length, 0);
  
  // Count by status
  const statusCounts = STATUS_OPTIONS.reduce((acc, option) => {
    acc[option.value] = Array.from(statuses.values()).filter(s => s === option.value).length;
    return acc;
  }, {} as Record<CustomerStatus, number>);

  const handleStatusChange = async (account: string, status: CustomerStatus) => {
    setStatuses(prev => {
      const next = new Map(prev);
      next.set(account, status);
      return next;
    });

    // Persist to database
    if (onStatusChange) {
      onStatusChange(account, status);
    }
  };

  const exportAll = () => {
    const allMessages = customers
      .map(c => c.message)
      .join('\n\n---\n\n');
    
    const blob = new Blob([allMessages], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `訂單通知_${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportIssues = () => {
    const issueCustomers = customers.filter(c => {
      const status = statuses.get(c.account) || 'pending';
      return status === 'issue' || status === 'not_found';
    });
    
    if (issueCustomers.length === 0) {
      toast.info('沒有需要匯出的問題訂單');
      return;
    }
    
    const content = issueCustomers
      .map(c => {
        const status = statuses.get(c.account) || 'pending';
        const statusLabel = STATUS_OPTIONS.find(o => o.value === status)?.label || status;
        return `【${statusLabel}】${c.account}\n${c.message}`;
      })
      .join('\n\n---\n\n');
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `問題訂單_${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast.success(`已匯出 ${issueCustomers.length} 筆問題訂單`);
  };

  return (
    <div className="space-y-6">
      {/* 日期區間總覽 */}
      {dateRange && (
        <div className="bg-muted/50 border-2 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground">日期區間：</span>
            <Badge variant="secondary" className="border font-mono">
              {dateRange}
            </Badge>
          </div>
        </div>
      )}

      {/* Summary stats */}
      <div className="border-2 p-4 sm:p-6 bg-secondary">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div>
            <p className="text-2xl sm:text-3xl font-bold font-mono">{customers.length}</p>
            <p className="text-xs sm:text-sm text-muted-foreground uppercase tracking-wide">客戶數</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold font-mono">{totalItems}</p>
            <p className="text-xs sm:text-sm text-muted-foreground uppercase tracking-wide">商品數</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold font-mono">${formatCurrency(totalAmount)}</p>
            <p className="text-xs sm:text-sm text-muted-foreground uppercase tracking-wide">總金額</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold font-mono text-primary">
              {statusCounts.notified || 0}/{customers.length}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground uppercase tracking-wide">已通知</p>
          </div>
        </div>
        
        {/* Status breakdown */}
        <div className="mt-4 pt-4 border-t flex flex-wrap gap-2 justify-center">
          {STATUS_OPTIONS.map(option => (
            <button
              key={option.value}
              onClick={() => setStatusFilter(statusFilter === option.value ? 'all' : option.value)}
              className={cn(
                "px-2 sm:px-3 py-1 rounded border transition-all text-xs sm:text-sm",
                option.color,
                statusFilter === option.value && "ring-2 ring-primary ring-offset-1",
                statusFilter !== 'all' && statusFilter !== option.value && "opacity-40"
              )}
            >
              <span className="font-mono font-bold">{statusCounts[option.value] || 0}</span>
              <span className="ml-1">{option.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Automation mode toggle */}
      <div className="flex items-center gap-3 border-2 rounded-lg p-3 bg-muted/30" data-testid="automation-mode-toggle">
        <Bot className="h-4 w-4 text-muted-foreground" />
        <Switch checked={automationMode} onCheckedChange={(val) => {
          setAutomationMode(val);
          if (val) {
            setStatusFilter('pending');
          } else {
            setStatusFilter('all');
          }
        }} />
        <span className="text-sm font-medium">自動化模式</span>
        {automationMode && <Badge variant="secondary" className="border">僅顯示待處理</Badge>}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="搜尋客戶帳號..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 pr-9 border-2"
          data-testid="search-account"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-1.5 sm:gap-3 flex-wrap">
        <Button 
          variant="outline" 
          onClick={onReset}
          className="border-2 text-xs sm:text-sm h-8 sm:h-10 px-2 sm:px-4"
        >
          <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span className="ml-1">重新輸入</span>
        </Button>
        <Button 
          variant="outline" 
          onClick={exportAll}
          className="border-2 text-xs sm:text-sm h-8 sm:h-10 px-2 sm:px-4"
        >
          <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span className="ml-1">匯出全部</span>
        </Button>
        <Button 
          variant="outline" 
          onClick={exportIssues}
          className="border-2 text-xs sm:text-sm h-8 sm:h-10 px-2 sm:px-4"
          disabled={(statusCounts.issue || 0) + (statusCounts.not_found || 0) === 0}
        >
          <FileWarning className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span className="ml-1">問題 ({(statusCounts.issue || 0) + (statusCounts.not_found || 0)})</span>
        </Button>
        <Button 
          onClick={scrollToNextPending}
          className="border-2 text-xs sm:text-sm h-8 sm:h-10 px-2 sm:px-4"
          disabled={(statusCounts.pending || 0) === 0}
        >
          <ChevronDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span className="ml-1">待處理 ({statusCounts.pending || 0})</span>
        </Button>
        {sessionId && (
          <>
            <Button
              variant="outline"
              onClick={async () => {
                if (shareToken) {
                  await navigator.clipboard.writeText(getShareUrl(shareToken));
                  toast.success('分享連結已複製');
                } else {
                  setSharing(true);
                  const token = await generateShareToken(sessionId);
                  setSharing(false);
                  if (token) {
                    setShareToken(token);
                    await navigator.clipboard.writeText(getShareUrl(token));
                    toast.success('分享連結已建立並複製到剪貼簿');
                  } else {
                    toast.error('建立分享連結失敗');
                  }
                }
              }}
              className="border-2 text-xs sm:text-sm h-8 sm:h-10 px-2 sm:px-4"
              disabled={sharing}
            >
              {shareToken ? <Link className="mr-2 h-4 w-4" /> : <Share2 className="mr-2 h-4 w-4" />}
              {sharing ? '建立中...' : shareToken ? '複製分享連結' : '建立分享連結'}
            </Button>
            {shareToken && (
              <Button
                variant="outline"
                onClick={async () => {
                  const success = await removeShareToken(sessionId);
                  if (success) {
                    setShareToken(null);
                    toast.success('已停止分享');
                  }
                }}
                className="border-2 text-destructive hover:text-destructive text-xs sm:text-sm h-8 sm:h-10 px-2 sm:px-4"
              >
                <Unlink className="mr-2 h-4 w-4" />
                停止分享
              </Button>
            )}
          </>
        )}
      </div>

      {/* Customer cards - single column */}
      <div className="grid gap-4 pb-16 lg:pb-0">
        {(() => {
          const filtered = customers.filter(c => {
            const s = statuses.get(c.account) || 'pending';
            const matchesStatus = automationMode ? s === 'pending' : (statusFilter === 'all' || s === statusFilter);
            const matchesSearch = !searchQuery || c.account.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesStatus && matchesSearch;
          });
          const pendingList = filtered.filter(c => (statuses.get(c.account) || 'pending') === 'pending');
          const pendingTotal = pendingList.length;

          return filtered.map((customer) => {
            const pendingIdx = pendingList.findIndex(c => c.account === customer.account);
            return (
              <div 
                key={customer.account}
                ref={(el) => {
                  if (el) cardRefs.current.set(customer.account, el);
                }}
              >
                <CustomerCard 
                  customer={customer}
                  status={statuses.get(customer.account) || 'pending'}
                  onStatusChange={(status) => handleStatusChange(customer.account, status)}
                  onCopyComplete={() => handleCopyComplete(customer.account)}
                  automationMode={automationMode}
                  queuePosition={pendingIdx >= 0 ? pendingIdx + 1 : undefined}
                  queueTotal={pendingIdx >= 0 ? pendingTotal : undefined}
                />
              </div>
            );
          });
        })()}
      </div>

      {/* Mobile sticky bottom bar */}
      <MobileBottomBar
        pendingCount={statusCounts.pending || 0}
        onScrollToNextPending={scrollToNextPending}
        onReset={onReset}
        onExportAll={exportAll}
        onScrollToTop={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      />

      {/* Desktop floating scroll-to-top button */}
      {showScrollTop && (
        <Button
          variant="outline"
          size="icon"
          className="hidden lg:flex fixed bottom-6 right-6 z-50 border-2 shadow-lg h-10 w-10"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ArrowUp className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

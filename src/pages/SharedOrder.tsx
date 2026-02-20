import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { getSharedSession } from "@/lib/orderSharing";
import { parseItemsFromMessage, formatCurrency, CustomerOrder } from "@/lib/orderParser";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Calendar, Loader2, AlertCircle, Copy, Check, ChevronDown, ArrowUp } from "lucide-react";
import { STATUS_OPTIONS, CustomerStatus } from "@/lib/orderStorage";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

function SharedCustomerCard({ customer, statusOption, isCompleted }: {
  customer: CustomerOrder;
  statusOption: typeof STATUS_OPTIONS[number];
  isCompleted: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [accountCopied, setAccountCopied] = useState(false);

  const copyMessage = async () => {
    await navigator.clipboard.writeText(customer.message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('已複製通知訊息');
  };

  const copyAccount = async () => {
    await navigator.clipboard.writeText(customer.account);
    setAccountCopied(true);
    setTimeout(() => setAccountCopied(false), 2000);
    toast.success('已複製用戶ID');
  };

  return (
    <Card className={cn("border-2", isCompleted && "opacity-70")}>
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-3 sm:gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg font-bold font-mono">{customer.account}</CardTitle>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={copyAccount}>
                {accountCopied ? <Check className="h-3 w-3 text-green-600" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
              </Button>
              <Badge className={cn("border", statusOption.color)}>{statusOption.label}</Badge>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Badge variant="secondary" className="border font-mono">{customer.dateRange}</Badge>
              <Badge variant="outline" className="border-2">{customer.items.length} 件商品</Badge>
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-bold font-mono">${formatCurrency(customer.total)}</p>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {customer.items.length > 0 && (
          <div className="p-3 bg-muted border-2 rounded font-mono text-sm space-y-1">
            {customer.items.map((item, idx) => (
              <div key={idx} className="flex justify-between gap-4">
                <span className="truncate">{item.date}{item.code} {item.name}</span>
                <span className="font-bold shrink-0">${item.price}</span>
              </div>
            ))}
          </div>
        )}
        <Button onClick={copyMessage} className="w-full border-2 font-bold" variant={copied ? "secondary" : "default"}>
          {copied ? <><Check className="mr-2 h-4 w-4" />已複製</> : <><Copy className="mr-2 h-4 w-4" />複製通知訊息</>}
        </Button>
      </CardContent>
    </Card>
  );
}

const SharedOrder = () => {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [customers, setCustomers] = useState<CustomerOrder[]>([]);
  const [statuses, setStatuses] = useState<Map<string, CustomerStatus>>(new Map());
  const [statusFilter, setStatusFilter] = useState<CustomerStatus | 'all'>('all');

  useEffect(() => {
    if (!token) return;

    const load = async () => {
      const result = await getSharedSession(token);
      if (!result) {
        setError(true);
        setLoading(false);
        return;
      }

      const loaded: CustomerOrder[] = result.customers.map((c: any) => ({
        account: c.account,
        dateRange: c.date_range || "",
        items: parseItemsFromMessage(c.message || ""),
        total: c.total,
        message: c.message || "",
      }));

      const loadedStatuses = new Map<string, CustomerStatus>();
      result.customers.forEach((c: any) => loadedStatuses.set(c.account, c.status as CustomerStatus));

      setSession(result.session);
      setCustomers(loaded);
      setStatuses(loadedStatuses);
      setLoading(false);
    };

    load();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <AlertCircle className="h-12 w-12 mx-auto text-destructive" />
          <h1 className="text-xl font-bold">找不到此分享連結</h1>
          <p className="text-muted-foreground">連結可能已失效或不存在</p>
        </div>
      </div>
    );
  }

  const totalAmount = customers.reduce((sum, c) => sum + c.total, 0);
  const totalItems = customers.reduce((sum, c) => sum + c.items.length, 0);

  const statusCounts = STATUS_OPTIONS.reduce((acc, option) => {
    acc[option.value] = Array.from(statuses.values()).filter(s => s === option.value).length;
    return acc;
  }, {} as Record<CustomerStatus, number>);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b-2 bg-secondary">
        <div className="container py-4 sm:py-6">
          <div className="flex items-center gap-3">
            <div className="p-2 border-2 bg-primary text-primary-foreground">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-wide">
                訂單明細（分享檢視）
              </h1>
              <p className="hidden sm:block text-sm text-muted-foreground">
                此為唯讀分享頁面
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-4 sm:py-8 space-y-6">
        {session.date_range && (
          <div className="bg-muted/50 border-2 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">日期區間：</span>
              <Badge variant="secondary" className="border font-mono">
                {session.date_range}
              </Badge>
            </div>
          </div>
        )}

        {/* Summary */}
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

        {/* Customer cards (read-only) */}
        <div className="grid gap-4 pb-16 lg:pb-0">
          {customers
            .filter(c => statusFilter === 'all' || (statuses.get(c.account) || 'pending') === statusFilter)
            .map((customer) => {
            const status = statuses.get(customer.account) || 'pending';
            const statusOption = STATUS_OPTIONS.find(s => s.value === status) || STATUS_OPTIONS[0];
            const isCompleted = status !== 'pending';

            return (
              <div key={customer.account} data-account={customer.account}>
                <SharedCustomerCard
                  customer={customer}
                  statusOption={statusOption}
                  isCompleted={isCompleted}
                />
              </div>
            );
          })}
        </div>
      </main>

      {/* Mobile/Tablet sticky bottom bar */}
      <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden border-t-2 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="flex items-center justify-around py-2 px-2 gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="flex-1 flex-col h-auto py-1.5 gap-0.5 text-xs"
            onClick={() => {
              const pending = customers.filter(c => (statuses.get(c.account) || 'pending') === 'pending');
              if (pending.length === 0) {
                toast.info('所有客戶都已處理完成！');
                return;
              }
              const el = document.querySelector(`[data-account="${pending[0].account}"]`);
              el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              toast.success(`跳至 ${pending[0].account}（剩餘 ${pending.length} 位）`);
            }}
            disabled={(statusCounts.pending || 0) === 0}
          >
            <ChevronDown className="h-4 w-4" />
            <span>待處理 ({statusCounts.pending || 0})</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="flex-1 flex-col h-auto py-1.5 gap-0.5 text-xs"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <ArrowUp className="h-4 w-4" />
            <span>回頂部</span>
          </Button>
        </div>
      </div>

      <footer className={cn("border-t-2 bg-muted mt-auto hidden lg:block")}>
        <div className="container py-4 text-center text-sm text-muted-foreground">
          訂單整理工具 • 分享檢視
        </div>
      </footer>
    </div>
  );
};

export default SharedOrder;

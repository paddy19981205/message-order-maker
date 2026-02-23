import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Copy, Check, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { CustomerOrder, formatCurrency } from "@/lib/orderParser";
import { CustomerStatus, STATUS_OPTIONS } from "@/lib/orderStorage";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CustomerCardProps {
  customer: CustomerOrder;
  status: CustomerStatus;
  onStatusChange: (status: CustomerStatus) => void;
  onCopyComplete?: () => void;
  automationMode?: boolean;
  queuePosition?: number;
  queueTotal?: number;
}

export function CustomerCard({ 
  customer, status, onStatusChange, onCopyComplete,
  automationMode = false, queuePosition, queueTotal 
}: CustomerCardProps) {
  const [copied, setCopied] = useState(false);
  const [accountCopied, setAccountCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(customer.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      
      if (status === 'pending') {
        onStatusChange('notified');
        onCopyComplete?.();
      } else {
        toast.success('已複製通知訊息');
      }
    } catch (err) {
      console.error('Failed to copy:', err);
      toast.error('複製失敗');
    }
  };

  const copyAccount = async () => {
    try {
      await navigator.clipboard.writeText(customer.account);
      setAccountCopied(true);
      setTimeout(() => setAccountCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy account:', err);
    }
  };

  const currentStatusOption = STATUS_OPTIONS.find(s => s.value === status) || STATUS_OPTIONS[0];
  const isCompleted = status !== 'pending';

  // In automation mode, show flashing copy-message button after account is copied
  const showMessageHighlight = automationMode && accountCopied;

  return (
    <Card 
      data-testid={`customer-card-${customer.account}`}
      className={cn(
        "border-2 shadow-sm hover:shadow-md transition-all",
        isCompleted && "opacity-70"
      )}
    >
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-3 sm:gap-4">
          <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4 w-full sm:w-auto">
            {/* Queue position indicator */}
            {queuePosition != null && queueTotal != null && (
              <div className="pt-1">
                <Badge 
                  variant="outline" 
                  className="border-2 font-mono text-xs"
                  data-testid={`queue-position-${customer.account}`}
                >
                  {queuePosition}/{queueTotal}
                </Badge>
              </div>
            )}

            {/* Status selector */}
            <div className="pt-1">
              <Select 
                value={status} 
                onValueChange={(val) => onStatusChange(val as CustomerStatus)}
                data-testid={`status-select-${customer.account}`}
              >
                <SelectTrigger 
                  className="w-[110px] sm:w-[130px] h-8 border-2 text-xs"
                  data-testid={`status-select-${customer.account}`}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      <span className={cn("px-2 py-0.5 rounded text-xs font-medium", option.color)}>
                        {option.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CardTitle 
                  className={cn(
                    "text-lg font-bold font-mono cursor-pointer hover:text-primary transition-colors",
                    isCompleted && status !== 'notified' && "text-muted-foreground"
                  )}
                  onClick={copyAccount}
                  data-testid={`account-name-${customer.account}`}
                  title="點擊複製帳號"
                >
                  {customer.account}
                </CardTitle>
                {accountCopied && (
                  <Check className="h-4 w-4 text-green-600" data-testid={`account-copied-${customer.account}`} />
                )}
              </div>
              <div className="flex gap-2 flex-wrap">
                <Badge variant="secondary" className="border font-mono">
                  {customer.dateRange}
                </Badge>
                <Badge variant="outline" className="border-2">
                  {customer.items.length} 件商品
                </Badge>
                <Badge className={cn("border", currentStatusOption.color)}>
                  {currentStatusOption.label}
                </Badge>
              </div>
            </div>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xl sm:text-2xl font-bold font-mono">
              ${formatCurrency(customer.total)}
            </p>
            <p className="text-sm text-muted-foreground">總金額</p>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Automation mode: large copy-account button */}
        {automationMode && !accountCopied && (
          <Button
            onClick={copyAccount}
            variant="outline"
            className="w-full h-12 border-2 text-base font-bold"
            data-testid={`copy-account-${customer.account}`}
          >
            <Copy className="mr-2 h-5 w-5" />
            複製帳號：{customer.account}
          </Button>
        )}

        {/* Order items preview */}
        <div className="space-y-1">
          <button 
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {expanded ? '收起明細' : '展開明細'}
          </button>
          
          {expanded && (
            <div className="mt-2 p-3 bg-zinc-100 dark:bg-zinc-800 border-2 border-zinc-300 dark:border-zinc-600 rounded font-mono text-sm space-y-1">
              {customer.items.length === 0 ? (
                <div className="text-zinc-500 text-center py-2">
                  此訂單無儲存明細
                </div>
              ) : (
                customer.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between gap-4 text-zinc-800 dark:text-zinc-200">
                    <span className="truncate">
                      {item.date}{item.code} {item.name}
                    </span>
                    <span className="font-bold shrink-0">${item.price}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Copy message button */}
        <Button 
          onClick={copyToClipboard}
          className={cn(
            "w-full border-2 font-bold uppercase tracking-wide",
            showMessageHighlight && "animate-pulse ring-2 ring-primary ring-offset-2"
          )}
          variant={copied ? "secondary" : "default"}
          data-testid={`copy-message-${customer.account}`}
        >
          {copied ? (
            <>
              <Check className="mr-2 h-4 w-4" />
              已複製
            </>
          ) : (
            <>
              <Copy className="mr-2 h-4 w-4" />
              複製通知訊息
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

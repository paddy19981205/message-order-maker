import { useState, useEffect } from "react";
import { CustomerOrder, formatCurrency } from "@/lib/orderParser";
import { CustomerCard } from "./CustomerCard";
import { Button } from "@/components/ui/button";
import { Download, RotateCcw } from "lucide-react";
import { CustomerStatus, STATUS_OPTIONS } from "@/lib/orderStorage";

interface OrderResultsProps {
  customers: CustomerOrder[];
  onReset: () => void;
  sessionId?: string | null;
  onStatusChange?: (account: string, status: CustomerStatus) => void;
  initialStatuses?: Map<string, CustomerStatus>;
}

export function OrderResults({ 
  customers, 
  onReset, 
  sessionId, 
  onStatusChange,
  initialStatuses = new Map()
}: OrderResultsProps) {
  const [statuses, setStatuses] = useState<Map<string, CustomerStatus>>(initialStatuses);
  
  useEffect(() => {
    setStatuses(initialStatuses);
  }, [initialStatuses]);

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

  return (
    <div className="space-y-6">
      {/* Summary stats */}
      <div className="border-2 p-6 bg-secondary">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div>
            <p className="text-3xl font-bold font-mono">{customers.length}</p>
            <p className="text-sm text-muted-foreground uppercase tracking-wide">客戶數</p>
          </div>
          <div>
            <p className="text-3xl font-bold font-mono">{totalItems}</p>
            <p className="text-sm text-muted-foreground uppercase tracking-wide">商品數</p>
          </div>
          <div>
            <p className="text-3xl font-bold font-mono">${formatCurrency(totalAmount)}</p>
            <p className="text-sm text-muted-foreground uppercase tracking-wide">總金額</p>
          </div>
          <div>
            <p className="text-3xl font-bold font-mono text-primary">
              {statusCounts.notified || 0}/{customers.length}
            </p>
            <p className="text-sm text-muted-foreground uppercase tracking-wide">已通知</p>
          </div>
        </div>
        
        {/* Status breakdown */}
        <div className="mt-4 pt-4 border-t flex flex-wrap gap-3 justify-center">
          {STATUS_OPTIONS.map(option => (
            <div key={option.value} className={`px-3 py-1 rounded border ${option.color}`}>
              <span className="font-mono font-bold">{statusCounts[option.value] || 0}</span>
              <span className="ml-1 text-sm">{option.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button 
          variant="outline" 
          onClick={onReset}
          className="border-2"
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          重新輸入
        </Button>
        <Button 
          variant="outline" 
          onClick={exportAll}
          className="border-2"
        >
          <Download className="mr-2 h-4 w-4" />
          匯出全部
        </Button>
      </div>

      {/* Customer cards - single column */}
      <div className="grid gap-4">
        {customers.map((customer) => (
          <CustomerCard 
            key={customer.account} 
            customer={customer}
            status={statuses.get(customer.account) || 'pending'}
            onStatusChange={(status) => handleStatusChange(customer.account, status)}
          />
        ))}
      </div>
    </div>
  );
}

import { useState } from "react";
import { CustomerOrder, formatCurrency } from "@/lib/orderParser";
import { CustomerCard } from "./CustomerCard";
import { Button } from "@/components/ui/button";
import { Download, RotateCcw } from "lucide-react";

interface OrderResultsProps {
  customers: CustomerOrder[];
  onReset: () => void;
}

export function OrderResults({ customers, onReset }: OrderResultsProps) {
  const [notifiedAccounts, setNotifiedAccounts] = useState<Set<string>>(new Set());
  
  const totalAmount = customers.reduce((sum, c) => sum + c.total, 0);
  const totalItems = customers.reduce((sum, c) => sum + c.items.length, 0);
  const notifiedCount = notifiedAccounts.size;

  const handleNotifiedChange = (account: string, isNotified: boolean) => {
    setNotifiedAccounts(prev => {
      const next = new Set(prev);
      if (isNotified) {
        next.add(account);
      } else {
        next.delete(account);
      }
      return next;
    });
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
        <div className="grid grid-cols-4 gap-4 text-center">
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
            <p className="text-3xl font-bold font-mono text-primary">{notifiedCount}/{customers.length}</p>
            <p className="text-sm text-muted-foreground uppercase tracking-wide">已通知</p>
          </div>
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
            isNotified={notifiedAccounts.has(customer.account)}
            onNotifiedChange={(isNotified) => handleNotifiedChange(customer.account, isNotified)}
          />
        ))}
      </div>
    </div>
  );
}

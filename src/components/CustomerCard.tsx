import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Copy, Check, ChevronDown, ChevronUp } from "lucide-react";
import { CustomerOrder, formatCurrency } from "@/lib/orderParser";

interface CustomerCardProps {
  customer: CustomerOrder;
}

export function CustomerCard({ customer }: CustomerCardProps) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(customer.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <Card className="border-2 shadow-sm hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-lg font-bold font-mono">
              {customer.account}
            </CardTitle>
            <div className="flex gap-2 flex-wrap">
              <Badge variant="secondary" className="border font-mono">
                {customer.dateRange}
              </Badge>
              <Badge variant="outline" className="border-2">
                {customer.items.length} 件商品
              </Badge>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold font-mono">
              ${formatCurrency(customer.total)}
            </p>
            <p className="text-sm text-muted-foreground">總金額</p>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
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
            <div className="mt-2 p-3 bg-muted border-2 font-mono text-sm space-y-1">
              {customer.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-4">
                  <span className="truncate">
                    {item.date}{item.code} {item.name}
                  </span>
                  <span className="font-bold shrink-0">${item.price}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Copy button */}
        <Button 
          onClick={copyToClipboard}
          className="w-full border-2 font-bold uppercase tracking-wide"
          variant={copied ? "secondary" : "default"}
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

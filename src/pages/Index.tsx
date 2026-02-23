import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { OrderInput } from "@/components/OrderInput";
import { OrderResults } from "@/components/OrderResults";
import { ConfigPanel } from "@/components/ConfigPanel";
import { DateRangeSelector } from "@/components/DateRangeSelector";
import { parseOrderData, CustomerOrder, ParseConfig, DEFAULT_CONFIG, DateRangeOverride } from "@/lib/orderParser";
import { saveOrderSession, getOrderSessions, updateCustomerStatus, CustomerStatus } from "@/lib/orderStorage";
import { Package, History, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

const Index = () => {
  const [rawData, setRawData] = useState("");
  const [customers, setCustomers] = useState<CustomerOrder[]>([]);
  const [config, setConfig] = useState<ParseConfig>(DEFAULT_CONFIG);
  const [hasProcessed, setHasProcessed] = useState(false);
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [currentDateRange, setCurrentDateRange] = useState<string | null>(null);
  const [sessionCount, setSessionCount] = useState(0);
  const [customerStatuses, setCustomerStatuses] = useState<Map<string, CustomerStatus>>(new Map());
  const { toast } = useToast();
  const { signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    getOrderSessions().then(data => setSessionCount(data.length));
  }, []);

  const handleProcess = async () => {
    let dateOverride: DateRangeOverride | undefined;
    let dateRangeStr = "";
    
    if (startDate && endDate) {
      dateOverride = {
        startDate: format(startDate, "MMdd"),
        endDate: format(endDate, "MMdd"),
      };
      dateRangeStr = `${format(startDate, "MMdd")}~${format(endDate, "MMdd")}`;
    }
    
    const results = parseOrderData(rawData, config, dateOverride);
    setCustomers(results);
    setHasProcessed(true);
    
    const initialStatuses = new Map<string, CustomerStatus>();
    results.forEach(c => initialStatuses.set(c.account, 'pending'));
    setCustomerStatuses(initialStatuses);

    const sessionId = await saveOrderSession(results, dateRangeStr);
    if (sessionId) {
      setCurrentSessionId(sessionId);
      setCurrentDateRange(dateRangeStr || null);
      toast({
        title: "訂單已儲存",
        description: `成功處理 ${results.length} 位客戶的訂單`,
      });
      setSessionCount(prev => prev + 1);
    }
  };

  const handleReset = () => {
    setRawData("");
    setCustomers([]);
    setHasProcessed(false);
    setCurrentSessionId(null);
    setCurrentDateRange(null);
    setCustomerStatuses(new Map());
  };

  const handleStatusChange = async (account: string, status: CustomerStatus) => {
    if (currentSessionId) {
      await updateCustomerStatus(currentSessionId, account, status);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b-2 bg-secondary">
        <div className="container py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 border-2 bg-primary text-primary-foreground">
                <Package className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-wide">
                  訂單整理工具
                </h1>
                <p className="hidden sm:block text-sm text-muted-foreground">
                  將訂單資料轉換為客戶通知訊息 • 訂單自動儲存至雲端
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="border-2"
                onClick={() => navigate("/history")}
              >
                <History className="h-4 w-4" />
                <span className="hidden sm:inline ml-2">歷史記錄 ({sessionCount})</span>
              </Button>
              <Button
                variant="outline"
                className="border-2"
                onClick={signOut}
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline ml-2">登出</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-4 sm:py-8">
        {!hasProcessed ? (
          <div className="max-w-2xl mx-auto space-y-6">
            <OrderInput
              value={rawData}
              onChange={setRawData}
              onProcess={handleProcess}
            />
            <DateRangeSelector
              startDate={startDate}
              endDate={endDate}
              onStartDateChange={setStartDate}
              onEndDateChange={setEndDate}
            />
            <ConfigPanel config={config} onChange={setConfig} />
          </div>
        ) : (
          <OrderResults 
            customers={customers} 
            onReset={handleReset}
            sessionId={currentSessionId}
            onStatusChange={handleStatusChange}
            initialStatuses={customerStatuses}
            dateRange={currentDateRange}
          />
        )}
      </main>

      <footer className={cn("border-t-2 bg-muted mt-auto", hasProcessed && "hidden lg:block")}>
        <div className="container py-4 text-center text-sm text-muted-foreground">
          v1.0 • 快速將拍賣訂單轉換為客戶通知
        </div>
      </footer>
    </div>
  );
};

export default Index;

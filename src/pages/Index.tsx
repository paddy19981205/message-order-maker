import { useState, useEffect } from "react";
import { parseItemsFromMessage } from "@/lib/orderParser";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { OrderInput } from "@/components/OrderInput";
import { OrderResults } from "@/components/OrderResults";
import { OrderHistory } from "@/components/OrderHistory";
import { ConfigPanel } from "@/components/ConfigPanel";
import { DateRangeSelector } from "@/components/DateRangeSelector";
import { parseOrderData, CustomerOrder, ParseConfig, DEFAULT_CONFIG, DateRangeOverride } from "@/lib/orderParser";
import { saveOrderSession, getOrderSessions, OrderSession, getSessionCustomers, deleteOrderSession, updateCustomerStatus, CustomerStatus } from "@/lib/orderStorage";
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
  const [showHistory, setShowHistory] = useState(false);
  const [sessions, setSessions] = useState<OrderSession[]>([]);
  const [customerStatuses, setCustomerStatuses] = useState<Map<string, CustomerStatus>>(new Map());
  const { toast } = useToast();
  const { signOut } = useAuth();

  // Load sessions on mount
  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    const data = await getOrderSessions();
    setSessions(data);
  };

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
    
    // Initialize all statuses to pending
    const initialStatuses = new Map<string, CustomerStatus>();
    results.forEach(c => initialStatuses.set(c.account, 'pending'));
    setCustomerStatuses(initialStatuses);

    // Save to database
    const sessionId = await saveOrderSession(results, dateRangeStr);
    if (sessionId) {
      setCurrentSessionId(sessionId);
      setCurrentDateRange(dateRangeStr || null);
      toast({
        title: "訂單已儲存",
        description: `成功處理 ${results.length} 位客戶的訂單`,
      });
      loadSessions();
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
      loadSessions();
    }
  };

  const handleLoadSession = async (session: OrderSession) => {
    const customerData = await getSessionCustomers(session.id);
    
    // Convert to CustomerOrder format for display
    const loadedCustomers: CustomerOrder[] = customerData.map(c => ({
      account: c.account,
      dateRange: c.date_range || "",
      items: parseItemsFromMessage(c.message || ""), // Parse items from message
      total: c.total,
      message: c.message || "",
    }));
    
    // Load statuses
    const loadedStatuses = new Map<string, CustomerStatus>();
    customerData.forEach(c => loadedStatuses.set(c.account, c.status));
    
    setCustomers(loadedCustomers);
    setCustomerStatuses(loadedStatuses);
    setCurrentSessionId(session.id);
    setCurrentDateRange(session.date_range || null);
    setHasProcessed(true);
    setShowHistory(false);
  };

  const handleDeleteSession = async (sessionId: string) => {
    const success = await deleteOrderSession(sessionId);
    if (success) {
      toast({
        title: "已刪除記錄",
      });
      loadSessions();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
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
                onClick={() => setShowHistory(!showHistory)}
              >
                <History className="h-4 w-4" />
                <span className="hidden sm:inline ml-2">歷史記錄 ({sessions.length})</span>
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

      {/* Main content */}
      <main className="container py-4 sm:py-8">
        {showHistory ? (
          <OrderHistory
            sessions={sessions}
            onLoadSession={handleLoadSession}
            onDeleteSession={handleDeleteSession}
            onClose={() => setShowHistory(false)}
          />
        ) : !hasProcessed ? (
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

      {/* Footer - hidden on mobile when showing results (bottom bar replaces it) */}
      <footer className={cn("border-t-2 bg-muted mt-auto", hasProcessed && "hidden lg:block")}>
        <div className="container py-4 text-center text-sm text-muted-foreground">
          v1.0 • 快速將拍賣訂單轉換為客戶通知
        </div>
      </footer>
    </div>
  );
};

export default Index;

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { OrderInput } from "@/components/OrderInput";
import { OrderResults } from "@/components/OrderResults";
import { ConfigPanel } from "@/components/ConfigPanel";
import { DateRangeSelector } from "@/components/DateRangeSelector";
import { AppLayout } from "@/components/AppLayout";
import { parseOrderData, CustomerOrder, ParseConfig, DEFAULT_CONFIG, DateRangeOverride } from "@/lib/orderParser";
import { saveOrderSession, getOrderSessions, updateCustomerStatus, CustomerStatus } from "@/lib/orderStorage";
import { useToast } from "@/hooks/use-toast";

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
    <AppLayout historyCount={sessionCount} hideFooterOnMobile={hasProcessed}>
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
    </AppLayout>
  );
};

export default Index;

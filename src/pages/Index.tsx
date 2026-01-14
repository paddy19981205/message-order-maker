import { useState } from "react";
import { format } from "date-fns";
import { OrderInput } from "@/components/OrderInput";
import { OrderResults } from "@/components/OrderResults";
import { ConfigPanel } from "@/components/ConfigPanel";
import { DateRangeSelector } from "@/components/DateRangeSelector";
import { parseOrderData, CustomerOrder, ParseConfig, DEFAULT_CONFIG, DateRangeOverride } from "@/lib/orderParser";
import { Package } from "lucide-react";

const Index = () => {
  const [rawData, setRawData] = useState("");
  const [customers, setCustomers] = useState<CustomerOrder[]>([]);
  const [config, setConfig] = useState<ParseConfig>(DEFAULT_CONFIG);
  const [hasProcessed, setHasProcessed] = useState(false);
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();

  const handleProcess = () => {
    let dateOverride: DateRangeOverride | undefined;
    
    if (startDate && endDate) {
      dateOverride = {
        startDate: format(startDate, "MMdd"),
        endDate: format(endDate, "MMdd"),
      };
    }
    
    const results = parseOrderData(rawData, config, dateOverride);
    setCustomers(results);
    setHasProcessed(true);
  };

  const handleReset = () => {
    setRawData("");
    setCustomers([]);
    setHasProcessed(false);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b-2 bg-secondary">
        <div className="container py-6">
          <div className="flex items-center gap-3">
            <div className="p-2 border-2 bg-primary text-primary-foreground">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold uppercase tracking-wide">
                訂單整理工具
              </h1>
              <p className="text-sm text-muted-foreground">
                將訂單資料轉換為客戶通知訊息
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="container py-8">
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
          <OrderResults customers={customers} onReset={handleReset} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t-2 bg-muted mt-auto">
        <div className="container py-4 text-center text-sm text-muted-foreground">
          v1.0 • 快速將拍賣訂單轉換為客戶通知
        </div>
      </footer>
    </div>
  );
};

export default Index;

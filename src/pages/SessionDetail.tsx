import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { parseItemsFromMessage } from "@/lib/orderParser";
import { cn } from "@/lib/utils";
import { OrderResults } from "@/components/OrderResults";
import { CustomerOrder } from "@/lib/orderParser";
import { getSessionCustomers, updateCustomerStatus, CustomerStatus } from "@/lib/orderStorage";
import { supabase } from "@/integrations/supabase/client";
import { Package, History, LogOut, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";

const SessionDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [customers, setCustomers] = useState<CustomerOrder[]>([]);
  const [customerStatuses, setCustomerStatuses] = useState<Map<string, CustomerStatus>>(new Map());
  const [dateRange, setDateRange] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (id) loadSession(id);
  }, [id]);

  const loadSession = async (sessionId: string) => {
    setLoading(true);

    // Fetch session info
    const { data: session } = await supabase
      .from('order_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle();

    if (!session) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setDateRange(session.date_range);

    const customerData = await getSessionCustomers(sessionId);

    const loadedCustomers: CustomerOrder[] = customerData.map(c => ({
      account: c.account,
      dateRange: c.date_range || "",
      items: parseItemsFromMessage(c.message || ""),
      total: c.total,
      message: c.message || "",
    }));

    const loadedStatuses = new Map<string, CustomerStatus>();
    customerData.forEach(c => loadedStatuses.set(c.account, c.status));

    setCustomers(loadedCustomers);
    setCustomerStatuses(loadedStatuses);
    setLoading(false);
  };

  const handleStatusChange = async (account: string, status: CustomerStatus) => {
    if (id) {
      await updateCustomerStatus(id, account, status);
    }
  };

  const handleReset = () => {
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-12 text-center">
          <p className="text-lg font-bold mb-4">找不到此訂單記錄</p>
          <Button variant="outline" className="border-2" onClick={() => navigate("/history")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回歷史記錄
          </Button>
        </div>
      </div>
    );
  }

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
                <span className="hidden sm:inline ml-2">歷史記錄</span>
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
        <div className="mb-4">
          <Button variant="outline" className="border-2" onClick={() => navigate("/history")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回歷史記錄
          </Button>
        </div>
        <OrderResults
          customers={customers}
          onReset={handleReset}
          sessionId={id}
          onStatusChange={handleStatusChange}
          initialStatuses={customerStatuses}
          dateRange={dateRange}
        />
      </main>

      <footer className={cn("border-t-2 bg-muted mt-auto", customers.length > 0 && "hidden lg:block")}>
        <div className="container py-4 text-center text-sm text-muted-foreground">
          v1.0 • 快速將拍賣訂單轉換為客戶通知
        </div>
      </footer>
    </div>
  );
};

export default SessionDetail;

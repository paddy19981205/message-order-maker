import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { parseItemsFromMessage } from "@/lib/orderParser";
import { OrderResults } from "@/components/OrderResults";
import { AppLayout } from "@/components/AppLayout";
import { CustomerOrder } from "@/lib/orderParser";
import { getSessionCustomers, updateCustomerStatus, CustomerStatus } from "@/lib/orderStorage";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

const SessionDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (notFound) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <p className="text-lg font-bold mb-4">找不到此訂單記錄</p>
          <Button variant="outline" className="border-2" onClick={() => navigate("/history")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            返回歷史記錄
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout hideFooterOnMobile={customers.length > 0}>
      <div className="mb-4">
        <Button variant="outline" className="border-2" onClick={() => navigate("/history")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回歷史記錄
        </Button>
      </div>
      <OrderResults
        customers={customers}
        onReset={() => navigate("/")}
        sessionId={id}
        onStatusChange={handleStatusChange}
        initialStatuses={customerStatuses}
        dateRange={dateRange}
      />
    </AppLayout>
  );
};

export default SessionDetail;

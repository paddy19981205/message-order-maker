import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { OrderHistory } from "@/components/OrderHistory";
import { AppLayout } from "@/components/AppLayout";
import { getOrderSessions, OrderSession, deleteOrderSession } from "@/lib/orderStorage";
import { useToast } from "@/hooks/use-toast";

const History = () => {
  const [sessions, setSessions] = useState<OrderSession[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    const data = await getOrderSessions();
    setSessions(data);
  };

  const handleLoadSession = (session: OrderSession) => {
    navigate(`/history/${session.id}`);
  };

  const handleDeleteSession = async (sessionId: string) => {
    const success = await deleteOrderSession(sessionId);
    if (success) {
      toast({ title: "已刪除記錄" });
      loadSessions();
    }
  };

  return (
    <AppLayout showHistoryButton={false}>
      <OrderHistory
        sessions={sessions}
        onLoadSession={handleLoadSession}
        onDeleteSession={handleDeleteSession}
        onClose={() => navigate("/")}
      />
    </AppLayout>
  );
};

export default History;

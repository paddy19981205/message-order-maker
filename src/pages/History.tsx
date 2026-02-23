import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { OrderHistory } from "@/components/OrderHistory";
import { getOrderSessions, OrderSession, deleteOrderSession } from "@/lib/orderStorage";
import { Package, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

const History = () => {
  const [sessions, setSessions] = useState<OrderSession[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { signOut } = useAuth();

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
        <OrderHistory
          sessions={sessions}
          onLoadSession={handleLoadSession}
          onDeleteSession={handleDeleteSession}
          onClose={() => navigate("/")}
        />
      </main>

      <footer className="border-t-2 bg-muted mt-auto">
        <div className="container py-4 text-center text-sm text-muted-foreground">
          v1.0 • 快速將拍賣訂單轉換為客戶通知
        </div>
      </footer>
    </div>
  );
};

export default History;

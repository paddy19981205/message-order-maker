import { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Package, History, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: ReactNode;
  /** Extra buttons to render in the header actions area */
  headerActions?: ReactNode;
  /** Whether to hide footer on mobile (e.g. when bottom bar is shown) */
  hideFooterOnMobile?: boolean;
  /** Show history button in header (default: true) */
  showHistoryButton?: boolean;
  /** History count badge */
  historyCount?: number;
}

export function AppLayout({
  children,
  headerActions,
  hideFooterOnMobile = false,
  showHistoryButton = true,
  historyCount,
}: AppLayoutProps) {
  const navigate = useNavigate();
  const { signOut } = useAuth();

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
              {headerActions}
              {showHistoryButton && (
                <Button
                  variant="outline"
                  className="border-2"
                  onClick={() => navigate("/history")}
                >
                  <History className="h-4 w-4" />
                  <span className="hidden sm:inline ml-2">
                    歷史記錄{historyCount !== undefined ? ` (${historyCount})` : ""}
                  </span>
                </Button>
              )}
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

      <main className="container py-4 sm:py-8">{children}</main>

      <footer className={cn("border-t-2 bg-muted mt-auto", hideFooterOnMobile && "hidden lg:block")}>
        <div className="container py-4 text-center text-sm text-muted-foreground">
          v1.0 • 快速將拍賣訂單轉換為客戶通知
        </div>
      </footer>
    </div>
  );
}

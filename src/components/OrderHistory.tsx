import { OrderSession } from "@/lib/orderStorage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/orderParser";
import { ArrowLeft, Trash2, Eye, Calendar } from "lucide-react";
import { format } from "date-fns";
import { zhTW } from "date-fns/locale";

interface OrderHistoryProps {
  sessions: OrderSession[];
  onLoadSession: (session: OrderSession) => void;
  onDeleteSession: (sessionId: string) => void;
  onClose: () => void;
}

export function OrderHistory({ sessions, onLoadSession, onDeleteSession, onClose }: OrderHistoryProps) {
  // 收集所有不重複的日期區間
  const allDateRanges = [...new Set(
    sessions
      .map(s => s.date_range)
      .filter(Boolean)
  )] as string[];

  if (sessions.length === 0) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Button variant="outline" onClick={onClose} className="border-2">
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回
        </Button>
        <div className="text-center py-12 border-2 bg-muted/50">
          <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-lg font-bold">尚無歷史記錄</p>
          <p className="text-muted-foreground">處理訂單後會自動儲存於此</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={onClose} className="border-2">
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回
        </Button>
        <h2 className="text-lg font-bold uppercase tracking-wide">
          歷史記錄 ({sessions.length})
        </h2>
      </div>

      {/* 日期區間總覽 */}
      {allDateRanges.length > 0 && (
        <div className="bg-muted/50 border-2 rounded-lg p-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground">日期區間：</span>
            {allDateRanges.map((range, index) => (
              <Badge key={index} variant="secondary" className="border font-mono">
                {range}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4">
        {sessions.map((session) => (
          <Card key={session.id} className="border-2">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row items-start justify-between gap-2 sm:gap-4">
                <div className="space-y-1">
                  <CardTitle className="text-sm sm:text-base font-bold">
                    {format(new Date(session.created_at), "yyyy/MM/dd (EEEE) HH:mm", { locale: zhTW })}
                  </CardTitle>
                  <div className="flex gap-2 flex-wrap">
                    {session.date_range && (
                      <Badge variant="secondary" className="border font-mono">
                        {session.date_range}
                      </Badge>
                    )}
                    <Badge variant="outline" className="border-2">
                      {session.total_customers} 位客戶
                    </Badge>
                    <Badge variant="outline" className="border-2">
                      {session.total_items} 件商品
                    </Badge>
                    <Badge className="bg-primary/20 text-primary border border-primary/30">
                      已通知 {session.notified_count}/{session.total_customers}
                    </Badge>
                  </div>
                </div>
                <p className="text-lg sm:text-xl font-bold font-mono">
                  ${formatCurrency(session.total_amount)}
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => onLoadSession(session)}
                  className="border-2"
                >
                  <Eye className="mr-2 h-4 w-4" />
                  查看訂單
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onDeleteSession(session.id)}
                  className="border-2 text-destructive hover:text-destructive"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  刪除
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

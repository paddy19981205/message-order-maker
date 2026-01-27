import { useState } from "react";
import { ParseConfig, DEFAULT_CONFIG } from "@/lib/orderParser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Settings, ChevronDown, RotateCcw } from "lucide-react";

interface ConfigPanelProps {
  config: ParseConfig;
  onChange: (config: ParseConfig) => void;
}

export function ConfigPanel({ config, onChange }: ConfigPanelProps) {
  const [open, setOpen] = useState(false);

  const resetConfig = () => {
    onChange(DEFAULT_CONFIG);
  };

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <Button 
          variant="ghost" 
          className="w-full justify-between border-2 hover:bg-muted"
        >
          <span className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            進階設定
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </Button>
      </CollapsibleTrigger>
      
      <CollapsibleContent className="mt-4 space-y-4">
        <div className="grid gap-4 p-4 border-2 bg-muted/50">
          <div className="flex justify-end">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={resetConfig}
              className="text-muted-foreground"
            >
              <RotateCcw className="mr-2 h-3 w-3" />
              重設為預設值
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="datePrefix">日期前綴（月份）</Label>
            <Input
              id="datePrefix"
              value={config.datePrefix}
              onChange={(e) => onChange({ ...config, datePrefix: e.target.value })}
              placeholder="01"
              className="font-mono border-2"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="greeting">問候語模板</Label>
            <Input
              id="greeting"
              value={config.greetingTemplate}
              onChange={(e) => onChange({ ...config, greetingTemplate: e.target.value })}
              className="font-mono border-2 text-sm"
            />
            <p className="text-xs text-muted-foreground">
              可用變數: {'{帳號}'}, {'{起始日期}'}, {'{結束日期}'}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reminder">溫馨提醒內容（滿額）</Label>
            <Textarea
              id="reminder"
              value={config.reminderText}
              onChange={(e) => onChange({ ...config, reminderText: e.target.value })}
              className="min-h-[120px] font-mono text-sm border-2"
            />
          </div>

          {/* 條件式提醒設定 */}
          <div className="border-t-2 pt-4 mt-4">
            <h4 className="font-semibold mb-4">條件式提醒設定</h4>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="threshold">金額門檻 (元)</Label>
                <Input
                  id="threshold"
                  type="number"
                  value={config.amountThreshold}
                  onChange={(e) => onChange({ ...config, amountThreshold: parseInt(e.target.value) || 0 })}
                  className="font-mono border-2 w-32"
                />
                <p className="text-xs text-muted-foreground">
                  訂單金額未滿此門檻時，會使用下方的特別提醒文字
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reminderBelow">未滿門檻的溫馨提醒（完整內容）</Label>
                <Textarea
                  id="reminderBelow"
                  value={config.reminderTextBelowThreshold}
                  onChange={(e) => onChange({ ...config, reminderTextBelowThreshold: e.target.value })}
                  className="min-h-[120px] font-mono text-sm border-2"
                  placeholder="未滿門檻時使用的完整溫馨提醒文字..."
                />
                <p className="text-xs text-muted-foreground">
                  此文字會完全取代上方的溫馨提醒，用於未滿門檻的訂單
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="total">總金額提醒模板</Label>
            <Input
              id="total"
              value={config.totalTemplate}
              onChange={(e) => onChange({ ...config, totalTemplate: e.target.value })}
              className="font-mono border-2"
            />
            <p className="text-xs text-muted-foreground">
              可用變數: {'{總金額}'}
            </p>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

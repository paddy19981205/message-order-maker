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

          {/* 門檻設定 */}
          <div className="border-t-2 pt-4">
            <h3 className="font-bold text-sm mb-3">金額門檻設定</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="lowThreshold">低門檻金額 (NT$)</Label>
                <Input
                  id="lowThreshold"
                  type="number"
                  value={config.lowThreshold}
                  onChange={(e) => onChange({ ...config, lowThreshold: parseInt(e.target.value) || 0 })}
                  className="font-mono border-2"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="highThreshold">高門檻金額 (NT$)</Label>
                <Input
                  id="highThreshold"
                  type="number"
                  value={config.highThreshold}
                  onChange={(e) => onChange({ ...config, highThreshold: parseInt(e.target.value) || 0 })}
                  className="font-mono border-2"
                />
              </div>
            </div>
          </div>

          {/* 通用提醒訊息 */}
          <div className="border-t-2 pt-4 space-y-4">
            <h3 className="font-bold text-sm">通用提醒（所有客戶都會看到）</h3>
            
            <div className="space-y-2">
              <Label htmlFor="commonReminder">基本注意事項</Label>
              <Textarea
                id="commonReminder"
                value={config.commonReminder}
                onChange={(e) => onChange({ ...config, commonReminder: e.target.value })}
                className="min-h-[180px] font-mono text-sm border-2"
              />
            </div>
          </div>

          {/* 專屬提醒訊息 */}
          <div className="border-t-2 pt-4 space-y-4">
            <h3 className="font-bold text-sm">專屬提醒（依金額附加在訊息最後）</h3>
            <p className="text-xs text-muted-foreground">
              {config.lowThreshold} ~ {config.highThreshold - 1} 元的客戶只會看到通用提醒，不會附加額外訊息
            </p>
            
            <div className="space-y-2">
              <Label htmlFor="reminderBelowLow" className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 rounded text-xs">
                  未滿 {config.lowThreshold} 元
                </span>
                額外附加提醒
              </Label>
              <Textarea
                id="reminderBelowLow"
                value={config.reminderBelowLow}
                onChange={(e) => onChange({ ...config, reminderBelowLow: e.target.value })}
                className="min-h-[80px] font-mono text-sm border-2"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reminderAboveHigh" className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded text-xs">
                  滿 {config.highThreshold} 元以上
                </span>
                額外附加提醒
              </Label>
              <Textarea
                id="reminderAboveHigh"
                value={config.reminderAboveHigh}
                onChange={(e) => onChange({ ...config, reminderAboveHigh: e.target.value })}
                className="min-h-[80px] font-mono text-sm border-2"
              />
            </div>
          </div>

          <div className="space-y-2 border-t-2 pt-4">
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

import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Upload, FileText } from "lucide-react";

interface OrderInputProps {
  value: string;
  onChange: (value: string) => void;
  onProcess: () => void;
}

const SAMPLE_DATA = `帳號	車號	日期	標號	品名	金額	"親愛的客人您好，
以上為您 0112~0113的得標明細。以下是新客戶的統一溫馨提醒：
1.**越早結帳優惠越大！**星期一結帳優惠最多！
2.若本次未滿300元，可與其他商品合併出貨喔～
3.**本週最後出貨日為週五，**週五下班前系統將自動清除未結帳訂單。"
_ariel1030	-	112	G092	走貨運綠盆玫瑰花	298	
_ariel1030	-	112	G094	走貨運綠盆玫瑰花	298	
_ariel1030	-	112	G095	走超商綠盆玫瑰花優惠	238	
_ariel1030	-	112	G100	五吋迷你玫瑰	168	NT 1,002 元，請盡快結帳以便出貨
flower_lover88	-	113	H003	多肉盆栽組合	450	
flower_lover88	-	113	H015	迷你仙人掌	120	
flower_lover88	-	113	H022	空氣鳳梨	280	NT 850 元，請盡快結帳以便出貨`;

export function OrderInput({ value, onChange, onProcess }: OrderInputProps) {
  const loadSample = () => {
    onChange(SAMPLE_DATA);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      onChange(text);
    };
    reader.readAsText(file, 'UTF-8');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold uppercase tracking-wide">輸入訂單資料</h2>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={loadSample}
            className="border-2"
          >
            <FileText className="mr-2 h-4 w-4" />
            載入範例
          </Button>
          <label>
            <input
              type="file"
              accept=".tsv,.csv,.txt"
              className="hidden"
              onChange={handleFileUpload}
            />
            <Button variant="outline" size="sm" asChild className="border-2 cursor-pointer">
              <span>
                <Upload className="mr-2 h-4 w-4" />
                上傳檔案
              </span>
            </Button>
          </label>
        </div>
      </div>
      
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="貼上 TSV/CSV 格式的訂單資料，或點擊「載入範例」查看格式..."
        className="min-h-[200px] font-mono text-sm border-2 resize-y"
      />
      
      <Button 
        onClick={onProcess} 
        disabled={!value.trim()}
        className="w-full border-2 font-bold uppercase tracking-wide shadow-sm hover:shadow-md transition-shadow"
        size="lg"
      >
        處理訂單
      </Button>
    </div>
  );
}

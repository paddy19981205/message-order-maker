

## AI 瀏覽器自動化 UI/UX 優化

### 背景
你將使用 Comet 等 AI 瀏覽器工具自動化通知流程。目前流程是：**複製帳號 → 搜尋用戶 → 複製通知訊息 → 貼上**。以下優化將讓 AI 瀏覽器更容易辨識和操作元素。

### 優化項目

#### 1. 為所有可操作元素加上 `data-testid` 屬性
AI 瀏覽器靠選擇器定位元素，加上穩定的 `data-testid` 可大幅提升準確度與速度。

- 每張 CustomerCard 加上 `data-testid="customer-card-{account}"`
- 複製帳號按鈕：`data-testid="copy-account-{account}"`
- 複製通知訊息按鈕：`data-testid="copy-message-{account}"`
- 狀態選擇器：`data-testid="status-select-{account}"`
- 帳號文字：`data-testid="account-name-{account}"`

#### 2. 新增「自動化模式」按鈕列
在頁面頂部加一個「自動化模式」開關，開啟後：
- 自動篩選只顯示「待處理」的客戶
- 每張卡片顯示一個醒目的「一鍵複製帳號」按鈕（大按鈕，方便 AI 點擊）
- 複製帳號後，「複製通知訊息」按鈕會高亮閃爍提示下一步
- 複製通知訊息後，自動標記「已通知」並滾動到下一位

#### 3. 帳號文字直接可選取
目前帳號旁有小的複製按鈕，AI 瀏覽器不易點到。優化為：
- 帳號文字本身加上 `cursor-pointer` 點擊即複製
- 複製成功後顯示明顯的綠色勾勾反饋

#### 4. 新增順序工作流指示器
在每張卡片上顯示當前是第幾位待處理（如「3/12」），讓 AI 瀏覽器能確認進度。

### 技術細節

**修改檔案：**
- `src/components/CustomerCard.tsx` — 加 data-testid、帳號點擊複製、步驟指示
- `src/components/OrderResults.tsx` — 加自動化模式開關、傳遞序號資訊
- `src/lib/orderStorage.ts` — 若需要，新增 automationMode 的持久化（可選）

**CustomerCard 新增 props：**
```typescript
interface CustomerCardProps {
  customer: CustomerOrder;
  status: CustomerStatus;
  onStatusChange: (status: CustomerStatus) => void;
  onCopyComplete?: () => void;
  queuePosition?: number;  // 新增：在待處理佇列中的位置
  queueTotal?: number;     // 新增：待處理總數
}
```

**data-testid 範例：**
```tsx
<Card data-testid={`customer-card-${customer.account}`}>
  <Button data-testid={`copy-account-${customer.account}`} onClick={copyAccount}>
    複製帳號
  </Button>
  <Button data-testid={`copy-message-${customer.account}`} onClick={copyToClipboard}>
    複製通知訊息
  </Button>
</Card>
```

**自動化模式 UI：**
```tsx
<div className="flex items-center gap-2">
  <Switch checked={automationMode} onCheckedChange={setAutomationMode} />
  <span>自動化模式</span>
  {automationMode && <Badge>僅顯示待處理</Badge>}
</div>
```


# 花店訂單整理工具

把直播／社群訂單整理成每位客戶的商品明細、總金額與通知文字。

這個專案將重複的訂單整理工作做成網頁工具：匯入資料、依帳號分組、調整通知內容，再逐筆核對處理狀態。它也是我以產品需求、資料規則與互動介面實作工作工具的案例。

## 操作流程

1. 貼上以 Tab 分隔的訂單，或上傳文字檔；可先點「載入範例」查看格式。
2. 視需要指定日期區間、問候語、金額門檻與提醒文字。
3. 查看依客戶彙整的商品、總額與通知訊息。
4. 複製帳號及通知文字，標記待處理、已通知、找不到用戶、有問題或跳過。
5. 登入並完成 Supabase 設定後，可儲存批次、查詢歷史與更新處理狀態。

「已通知」是操作紀錄，不能代表訊息已送達或對方已讀。這個工具產生通知文字，沒有直接串接蝦皮訊息發送。

## 輸入與規則

核心解析器按 Tab 切欄，欄位順序為：

```text
帳號    車號    日期    標號    品名    金額    備註
```

實際資料需使用 Tab，表頭之後每行一筆商品。介面雖接受 .csv 副檔名，逗號分隔的 CSV 仍需先轉成 TSV；不能只更改副檔名。

- 同一帳號的商品合併成一張客戶卡，金額按商品列加總。
- 支援引號內的多行欄位，以及從表頭第七欄取得通知模板。
- 支援手動指定日期範圍，以及依金額門檻附加提醒。
- 目前金額以整數解析；小數、折扣、退款與其他欄位順序需另行確認。

## 程式結構

| 檔案 | 工作 |
| --- | --- |
| [src/lib/orderParser.ts](src/lib/orderParser.ts) | 解析、分組、加總與訊息模板 |
| [src/components/OrderInput.tsx](src/components/OrderInput.tsx) | 貼上、上傳與範例資料 |
| [src/components/CustomerCard.tsx](src/components/CustomerCard.tsx) | 客戶明細、複製與狀態 |
| [src/lib/orderStorage.ts](src/lib/orderStorage.ts) | 登入者的批次與歷史資料存取 |
| [src/lib/orderParser.test.ts](src/lib/orderParser.test.ts) | 解析器測試 |

## 本機開發

使用 React、TypeScript、Vite、Tailwind CSS、shadcn/ui 與 Supabase。

```sh
npm ci
npm run dev
```

本機環境需設定 VITE_SUPABASE_URL 與 VITE_SUPABASE_PUBLISHABLE_KEY；儲存歷史、登入及分享功能另依賴專案的 Supabase schema、驗證與存取規則。migration 位於 [supabase/migrations](supabase/migrations)。

```sh
npm test
npm run build
npm run lint
```



## 作者

[Philo Huang](https://github.com/paddy19981205) — Product Builder & Product Manager

[作品集](https://philohuang.lovable.app/) · [LinkedIn](https://www.linkedin.com/in/pei-ming-philo-huang-94a9b725b/)

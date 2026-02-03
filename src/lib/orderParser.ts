export interface OrderItem {
  account: string;
  carNo: string;
  date: string;
  code: string;
  name: string;
  price: number;
  remark: string;
}

export interface CustomerOrder {
  account: string;
  dateRange: string;
  items: OrderItem[];
  total: number;
  message: string;
}

export interface ParseConfig {
  datePrefix: string;
  greetingTemplate: string;
  // 門檻設定
  lowThreshold: number;      // 低門檻 (預設 300)
  highThreshold: number;     // 高門檻 (預設 1500)
  // 共用通用提醒（所有客戶都會看到）
  commonReminder: string;
  // 專屬提醒（依金額附加）
  reminderBelowLow: string;  // 未滿低門檻的額外提醒
  reminderAboveHigh: string; // 滿高門檻的額外提醒
  totalTemplate: string;
}

export interface DateRangeOverride {
  startDate: string; // Format: MMDD e.g. "0112"
  endDate: string;   // Format: MMDD e.g. "0113"
}

export const DEFAULT_CONFIG: ParseConfig = {
  datePrefix: '01',
  greetingTemplate: '親愛的{帳號}您好，\n以上為您 {起始日期}~{結束日期}的得標明細。',
  lowThreshold: 300,
  highThreshold: 1500,
  // 所有客戶都會看到的通用提醒
  commonReminder: `以下是新客戶的統一溫馨提醒：
1.**越早結帳優惠越大！**星期一結帳優惠最多！
2.若本次未滿300元，可與其他商品合併出貨喔～前一檔搶標商品在５件以下且前台小幫手還未印單撿貨@可以兩檔合併(最多兩檔)~
3.**本週最後出貨日為週五，**週五下班前系統將自動清除未結帳訂單。請儘早結帳以確保順利出貨。
4.若有2次以上未結帳紀錄，或者單次棄單刪單超過1000元。將列入黑名單處理。
5.**結帳方式：**請至我們的賣場，在「加入購物車」時，將數量調整為您的總得標金額。
6. 未取件需補償運費及植株損失
7. 收到商品有異常請於48hr(2天內)拍照至聊聊溝通反映，並請同步提供出貨明細照片會盡快協助買家處理。`,
  // 未滿低門檻的額外提醒
  reminderBelowLow: `⚠️ 您好。因人力物力紙箱蝦皮抽成影響，本店最低消費為300元。請加購其他商品滿300元，方便出貨喔～`,
  // 滿高門檻的額外提醒
  reminderAboveHigh: `🎉 您好。您已經消費滿1500元，可獲得9折優惠券。請問您有9折VIP嗎？
方便讓小編協助您使用蝦皮9折優惠券嗎？`,
  totalTemplate: 'NT {總金額} 元',
};

interface ExtractedTemplate {
  fullTemplate: string;
  datePattern: string | null;
}

/**
 * Parse a single line into fields, handling quoted content
 */
function parseFieldsWithQuotes(line: string): string[] {
  const fields: string[] = [];
  let currentField = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // Escaped quote
        currentField += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === '\t' && !inQuotes) {
      fields.push(currentField);
      currentField = '';
    } else {
      currentField += char;
    }
  }
  
  fields.push(currentField);
  return fields;
}

/**
 * Parse TSV/CSV that may contain quoted multi-line fields
 * Properly handles multi-line quoted content in header
 */
function parseRawData(rawData: string): { headerFields: string[]; dataLines: string[][] } {
  // First, split by lines while respecting quotes
  const allRecords: string[][] = [];
  let currentRecord: string[] = [];
  let currentField = '';
  let inQuotes = false;
  
  for (let i = 0; i < rawData.length; i++) {
    const char = rawData[i];
    
    if (char === '"') {
      if (inQuotes && rawData[i + 1] === '"') {
        // Escaped quote
        currentField += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === '\t' && !inQuotes) {
      currentRecord.push(currentField);
      currentField = '';
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      // End of record
      currentRecord.push(currentField);
      if (currentRecord.some(f => f.trim())) {
        allRecords.push(currentRecord);
      }
      currentRecord = [];
      currentField = '';
      // Skip \r\n combination
      if (char === '\r' && rawData[i + 1] === '\n') {
        i++;
      }
    } else {
      currentField += char;
    }
  }
  
  // Don't forget the last record
  currentRecord.push(currentField);
  if (currentRecord.some(f => f.trim())) {
    allRecords.push(currentRecord);
  }
  
  if (allRecords.length === 0) {
    return { headerFields: [], dataLines: [] };
  }
  
  // First record is header
  const headerFields = allRecords[0].map(f => f.trim());
  const dataLines = allRecords.slice(1);
  
  return { headerFields, dataLines };
}

/**
 * Check if a record looks like an order (has account pattern and numeric price)
 */
function isValidOrderRecord(fields: string[]): boolean {
  if (fields.length < 6) return false;
  
  const account = fields[0]?.trim();
  const priceStr = fields[5]?.trim();
  
  // Must have account
  if (!account || account.length === 0) return false;
  
  // Skip header row (check for common header names)
  const lowerAccount = account.toLowerCase();
  if (lowerAccount === '帳號' || lowerAccount === 'account') return false;
  
  // Price must be numeric
  const price = parseInt(priceStr || '0', 10);
  if (isNaN(price)) return false;
  
  return true;
}

/**
 * Extract template from the 7th column of header row
 */
function extractTemplateFromHeader(headerFields: string[]): ExtractedTemplate | null {
  if (headerFields.length < 7) {
    return null;
  }
  
  const templateField = headerFields[6];
  
  if (!templateField || templateField.trim().length < 10) {
    return null;
  }
  
  // Clean up the template
  let template = templateField.trim();
  
  // Look for date pattern like "0112~0113" or "0112～0113"
  const datePatternMatch = template.match(/(\d{4}[~～]\d{4})/);
  const datePattern = datePatternMatch ? datePatternMatch[1] : null;
  
  return {
    fullTemplate: template,
    datePattern,
  };
}

/**
 * Apply template with customer-specific replacements
 */
function applyTemplate(
  template: string,
  account: string,
  startDate: string,
  endDate: string,
  datePattern: string | null
): string {
  let result = template;
  
  // Replace generic customer placeholder with actual account
  result = result.replace(/親愛的客人/g, `親愛的${account}`);
  
  // Replace date pattern if found
  if (datePattern) {
    const newDateRange = startDate === endDate ? startDate : `${startDate}~${endDate}`;
    result = result.replace(datePattern, newDateRange);
  }
  
  return result;
}

export function parseOrderData(
  rawData: string, 
  config: ParseConfig = DEFAULT_CONFIG,
  dateRangeOverride?: DateRangeOverride
): CustomerOrder[] {
  const { headerFields, dataLines } = parseRawData(rawData);
  
  console.log('[OrderParser] Header fields:', headerFields.length);
  console.log('[OrderParser] Data lines:', dataLines.length);
  
  if (dataLines.length === 0) {
    return [];
  }

  // Try to extract template from header
  const extractedTemplate = extractTemplateFromHeader(headerFields);
  console.log('[OrderParser] Extracted template:', extractedTemplate ? 'yes' : 'no');

  // Parse orders from data lines
  const orders: OrderItem[] = [];
  let skippedCount = 0;
  
  for (const fields of dataLines) {
    if (!isValidOrderRecord(fields)) {
      skippedCount++;
      continue;
    }

    const account = fields[0]?.trim();
    const price = parseInt(fields[5]?.trim() || '0', 10);

    orders.push({
      account,
      carNo: fields[1]?.trim() || '-',
      date: fields[2]?.trim() || '',
      code: fields[3]?.trim() || '',
      name: fields[4]?.trim() || '',
      price,
      remark: fields[6]?.trim() || '',
    });
  }

  console.log('[OrderParser] Valid orders:', orders.length, ', Skipped:', skippedCount);

  // Group by account
  const grouped = new Map<string, OrderItem[]>();
  for (const order of orders) {
    const existing = grouped.get(order.account) || [];
    existing.push(order);
    grouped.set(order.account, existing);
  }

  console.log('[OrderParser] Unique customers:', grouped.size);

  // Generate messages for each customer
  const results: CustomerOrder[] = [];
  
  for (const [account, items] of grouped) {
    // Use override dates if provided, otherwise calculate from data
    let startDate: string;
    let endDate: string;

    if (dateRangeOverride) {
      startDate = dateRangeOverride.startDate;
      endDate = dateRangeOverride.endDate;
    } else {
      const dates = items.map(item => item.date).filter(Boolean);
      const minDate = dates.length > 0 ? Math.min(...dates.map(d => parseInt(d, 10))) : 0;
      const maxDate = dates.length > 0 ? Math.max(...dates.map(d => parseInt(d, 10))) : 0;
      
      startDate = `${config.datePrefix}${String(minDate).padStart(2, '0')}`;
      endDate = `${config.datePrefix}${String(maxDate).padStart(2, '0')}`;
    }

    const dateRange = startDate === endDate ? startDate : `${startDate}~${endDate}`;

    const total = items.reduce((sum, item) => sum + item.price, 0);
    const formattedTotal = total.toLocaleString('en-US');

    // Build order details
    const orderDetails = items
      .map(item => `${item.date}${item.code}${item.name}${item.price}`)
      .join('\n');

    // Build total line
    const totalLine = config.totalTemplate.replace('{總金額}', formattedTotal);

    // 根據金額決定是否附加專屬提醒
    let extraReminder = '';
    if (total < config.lowThreshold) {
      extraReminder = `\n\n${config.reminderBelowLow}`;
    } else if (total >= config.highThreshold) {
      extraReminder = `\n\n${config.reminderAboveHigh}`;
    }

    let message: string;

    if (extractedTemplate) {
      // Use extracted template from header
      const appliedTemplate = applyTemplate(
        extractedTemplate.fullTemplate,
        account,
        startDate,
        endDate,
        extractedTemplate.datePattern
      );
      message = `${appliedTemplate}\n\n${orderDetails}\n${totalLine}${extraReminder}`;
    } else {
      // Fallback to config-based template
      const greeting = config.greetingTemplate
        .replace('{帳號}', account)
        .replace('{起始日期}', startDate)
        .replace('{結束日期}', endDate);

      message = `${greeting}\n${config.commonReminder}\n\n${orderDetails}\n${totalLine}${extraReminder}`;
    }

    results.push({
      account,
      dateRange,
      items,
      total,
      message,
    });
  }

  return results;
}

export function formatCurrency(amount: number): string {
  return amount.toLocaleString('en-US');
}

// Parse items from message text (for loading from history)
export function parseItemsFromMessage(message: string): OrderItem[] {
  const items: OrderItem[] = [];
  const lines = message.split('\n');
  
  // 商品明細格式：日期(3-4碼) + 編號(字母+數字) + 品名 + 金額
  // 例如：110A103雪花肥牛品種玫瑰優惠98
  const itemPattern = /^(\d{3,4})([A-Za-z]\d*)(.+?)(\d+)$/;
  
  for (const line of lines) {
    const trimmed = line.trim();
    const match = trimmed.match(itemPattern);
    if (match) {
      items.push({
        account: '',
        carNo: '',
        date: match[1],
        code: match[2],
        name: match[3].trim(),
        price: parseInt(match[4], 10),
        remark: '',
      });
    }
  }
  
  return items;
}

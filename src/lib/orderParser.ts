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
  reminderText: string;
  totalTemplate: string;
}

export interface DateRangeOverride {
  startDate: string; // Format: MMDD e.g. "0112"
  endDate: string;   // Format: MMDD e.g. "0113"
}

export const DEFAULT_CONFIG: ParseConfig = {
  datePrefix: '01',
  greetingTemplate: '親愛的{帳號}您好，以上為您 {起始日期}~{結束日期}的得標明細。',
  reminderText: '以下是新客戶的統一溫馨提醒：1.**越早結帳優惠越大！**星期一結帳優惠最多！2.若本次未滿300元，可與其他商品合併出貨喔～前一檔搶標商品在５件以下且前台小幫手還未印單撿貨@可以兩檔合併(最多兩檔)~3.**本週最後出貨日為週五，**週五下班前系統將自動清除未結帳訂單。請儘早結帳以確保順利出貨。4.若有2次以上未結帳紀錄，或者單次棄單刪單超過1000元。將列入黑名單處理。5.**結帳方式：**請至我們的 $1 賣場，在「加入購物車」寸，將數量調整為您的總得標金額。6. 未取件 需補償運費及植株損失7. 收到商品有異常請於48hr(2天內)拍照至聊聊溝通反映，並請同步提供出貨明細照片會盡快協助買家處理。',
  totalTemplate: 'NT {總金額} 元，請盡快結帳以便出貨',
};

interface ExtractedTemplate {
  fullTemplate: string;
  datePattern: string | null; // The original date range like "0112~0113"
}

/**
 * Parse TSV/CSV that may contain quoted multi-line fields
 * Returns an array of fields for each line, handling quoted content properly
 */
function parseLineWithQuotes(rawData: string): { headerFields: string[]; dataLines: string[] } {
  const lines: string[] = [];
  let currentLine = '';
  let inQuotes = false;
  
  for (let i = 0; i < rawData.length; i++) {
    const char = rawData[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
      currentLine += char;
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (currentLine.trim()) {
        lines.push(currentLine);
      }
      currentLine = '';
      // Skip \r\n combination
      if (char === '\r' && rawData[i + 1] === '\n') {
        i++;
      }
    } else {
      currentLine += char;
    }
  }
  
  if (currentLine.trim()) {
    lines.push(currentLine);
  }
  
  if (lines.length === 0) {
    return { headerFields: [], dataLines: [] };
  }
  
  // Parse header line with potential quoted fields
  const headerFields = parseFieldsWithQuotes(lines[0]);
  const dataLines = lines.slice(1);
  
  return { headerFields, dataLines };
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
 * Extract template from the 7th column of header row
 */
function extractTemplateFromHeader(headerFields: string[]): ExtractedTemplate | null {
  if (headerFields.length < 7) {
    return null;
  }
  
  const templateField = headerFields[6]; // 0-indexed, 7th column
  
  if (!templateField || templateField.trim().length < 10) {
    return null;
  }
  
  // Clean up the template - remove outer quotes if present
  let template = templateField.trim();
  if (template.startsWith('"') && template.endsWith('"')) {
    template = template.slice(1, -1);
  }
  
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
  const { headerFields, dataLines } = parseLineWithQuotes(rawData);
  
  if (dataLines.length === 0) {
    return [];
  }

  // Try to extract template from header
  const extractedTemplate = extractTemplateFromHeader(headerFields);

  // Parse orders from data lines
  const orders: OrderItem[] = [];
  
  for (const line of dataLines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;

    // Try tab first, then comma
    let fields = trimmedLine.split('\t');
    if (fields.length < 6) {
      fields = trimmedLine.split(',');
    }

    if (fields.length < 6) continue;

    const account = fields[0]?.trim();
    const price = parseInt(fields[5]?.trim() || '0', 10);

    // Skip invalid rows
    if (!account || isNaN(price)) continue;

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

  // Group by account
  const grouped = new Map<string, OrderItem[]>();
  for (const order of orders) {
    const existing = grouped.get(order.account) || [];
    existing.push(order);
    grouped.set(order.account, existing);
  }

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
      message = `${appliedTemplate}\n\n${orderDetails}\n${totalLine}`;
    } else {
      // Fallback to config-based template
      const greeting = config.greetingTemplate
        .replace('{帳號}', account)
        .replace('{起始日期}', startDate)
        .replace('{結束日期}', endDate);

      message = `${greeting}${config.reminderText}\n\n${orderDetails}\n${totalLine}`;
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

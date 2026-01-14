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

export const DEFAULT_CONFIG: ParseConfig = {
  datePrefix: '01',
  greetingTemplate: '親愛的{帳號}您好，以上為您 {起始日期}~{結束日期}的得標明細。',
  reminderText: '以下是新客戶的統一溫馨提醒：1.**越早結帳優惠越大！**星期一結帳優惠最多！2.若本次未滿300元，可與其他商品合併出貨喔～前一檔搶標商品在５件以下且前台小幫手還未印單撿貨@可以兩檔合併(最多兩檔)~3.**本週最後出貨日為週五，**週五下班前系統將自動清除未結帳訂單。請儘早結帳以確保順利出貨。4.若有2次以上未結帳紀錄，或者單次棄單刪單超過1000元。將列入黑名單處理。5.**結帳方式：**請至我們的 $1 賣場，在「加入購物車」寸，將數量調整為您的總得標金額。6. 未取件 需補償運費及植株損失7. 收到商品有異常請於48hr(2天內)拍照至聊聊溝通反映，並請同步提供出貨明細照片會盡快協助買家處理。',
  totalTemplate: 'NT {總金額} 元，請盡快結帳以便出貨',
};

export function parseOrderData(rawData: string, config: ParseConfig = DEFAULT_CONFIG): CustomerOrder[] {
  const lines = rawData.trim().split('\n');
  
  if (lines.length < 2) {
    return [];
  }

  // Skip header line and parse orders
  const orders: OrderItem[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Try tab first, then comma
    let fields = line.split('\t');
    if (fields.length < 6) {
      fields = line.split(',');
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
    const dates = items.map(item => item.date).filter(Boolean);
    const minDate = dates.length > 0 ? Math.min(...dates.map(d => parseInt(d, 10))) : 0;
    const maxDate = dates.length > 0 ? Math.max(...dates.map(d => parseInt(d, 10))) : 0;
    
    const startDate = `${config.datePrefix}${String(minDate).padStart(2, '0')}`;
    const endDate = `${config.datePrefix}${String(maxDate).padStart(2, '0')}`;
    const dateRange = startDate === endDate ? startDate : `${startDate}~${endDate}`;

    const total = items.reduce((sum, item) => sum + item.price, 0);
    const formattedTotal = total.toLocaleString('en-US');

    // Build greeting
    const greeting = config.greetingTemplate
      .replace('{帳號}', account)
      .replace('{起始日期}', startDate)
      .replace('{結束日期}', endDate);

    // Build order details
    const orderDetails = items
      .map(item => `${item.date}${item.code}${item.name}${item.price}`)
      .join('\n');

    // Build total line
    const totalLine = config.totalTemplate.replace('{總金額}', formattedTotal);

    // Combine message
    const message = `${greeting}${config.reminderText}\n\n${orderDetails}\n${totalLine}`;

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

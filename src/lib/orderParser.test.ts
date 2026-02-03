import { describe, it, expect } from "vitest";
import { parseOrderData, DEFAULT_CONFIG } from "./orderParser";

// 模擬訂單資料的輔助函數
function createMockOrderData(account: string, price: number): string {
  return `帳號\t車號\t日期\t編號\t品名\t金額\t備註
${account}\t001\t01\tA01\t測試商品\t${price}\t`;
}

describe("orderParser - 雙門檻提醒系統", () => {
  describe("未滿低門檻（< 300元）", () => {
    it("應該顯示 commonReminder + reminderBelowLow", () => {
      const data = createMockOrderData("testUser", 150);
      const results = parseOrderData(data, DEFAULT_CONFIG);
      
      expect(results.length).toBe(1);
      expect(results[0].total).toBe(150);
      
      // 應該包含通用提醒
      expect(results[0].message).toContain("越早結帳，優惠越多");
      expect(results[0].message).toContain("本週最後出貨日為週五");
      
      // 應該包含低門檻專屬提醒
      expect(results[0].message).toContain("⚠️");
      expect(results[0].message).toContain("本店最低消費為300元");
      expect(results[0].message).toContain("請加購其他商品滿300元");
      
      // 不應該包含高門檻提醒
      expect(results[0].message).not.toContain("🎉");
      expect(results[0].message).not.toContain("9折優惠券");
    });

    it("金額為 299 時應該顯示低門檻提醒", () => {
      const data = createMockOrderData("testUser", 299);
      const results = parseOrderData(data, DEFAULT_CONFIG);
      
      expect(results[0].message).toContain("⚠️");
      expect(results[0].message).toContain("本店最低消費為300元");
    });
  });

  describe("介於中間（300 ~ 1499元）", () => {
    it("應該只顯示 commonReminder，不附加額外提醒", () => {
      const data = createMockOrderData("testUser", 500);
      const results = parseOrderData(data, DEFAULT_CONFIG);
      
      expect(results.length).toBe(1);
      expect(results[0].total).toBe(500);
      
      // 應該包含通用提醒
      expect(results[0].message).toContain("越早結帳，優惠越多");
      expect(results[0].message).toContain("本週最後出貨日為週五");
      
      // 不應該包含任何專屬提醒
      expect(results[0].message).not.toContain("⚠️");
      expect(results[0].message).not.toContain("本店最低消費為300元");
      expect(results[0].message).not.toContain("🎉");
      expect(results[0].message).not.toContain("9折優惠券");
    });

    it("金額剛好 300 時不應該顯示低門檻提醒", () => {
      const data = createMockOrderData("testUser", 300);
      const results = parseOrderData(data, DEFAULT_CONFIG);
      
      expect(results[0].message).not.toContain("⚠️");
      expect(results[0].message).not.toContain("本店最低消費為300元");
    });

    it("金額為 1499 時不應該顯示高門檻提醒", () => {
      const data = createMockOrderData("testUser", 1499);
      const results = parseOrderData(data, DEFAULT_CONFIG);
      
      expect(results[0].message).not.toContain("🎉");
      expect(results[0].message).not.toContain("9折優惠券");
    });
  });

  describe("滿高門檻（>= 1500元）", () => {
    it("應該顯示 commonReminder + reminderAboveHigh", () => {
      const data = createMockOrderData("testUser", 1500);
      const results = parseOrderData(data, DEFAULT_CONFIG);
      
      expect(results.length).toBe(1);
      expect(results[0].total).toBe(1500);
      
      // 應該包含通用提醒
      expect(results[0].message).toContain("越早結帳，優惠越多");
      expect(results[0].message).toContain("本週最後出貨日為週五");
      
      // 應該包含高門檻專屬提醒
      expect(results[0].message).toContain("🎉");
      expect(results[0].message).toContain("9折優惠券");
      expect(results[0].message).toContain("9折VIP");
      
      // 不應該包含低門檻提醒
      expect(results[0].message).not.toContain("⚠️");
      expect(results[0].message).not.toContain("本店最低消費為300元");
    });

    it("金額為 2000 時應該顯示高門檻提醒", () => {
      const data = createMockOrderData("testUser", 2000);
      const results = parseOrderData(data, DEFAULT_CONFIG);
      
      expect(results[0].message).toContain("🎉");
      expect(results[0].message).toContain("9折優惠券");
    });
  });

  describe("多筆訂單累加", () => {
    it("多筆訂單累加未滿 300 應顯示低門檻提醒", () => {
      const data = `帳號\t車號\t日期\t編號\t品名\t金額\t備註
testUser\t001\t01\tA01\t商品1\t100\t
testUser\t002\t01\tA02\t商品2\t50\t`;
      
      const results = parseOrderData(data, DEFAULT_CONFIG);
      
      expect(results[0].total).toBe(150);
      expect(results[0].message).toContain("⚠️");
    });

    it("多筆訂單累加滿 1500 應顯示高門檻提醒", () => {
      const data = `帳號\t車號\t日期\t編號\t品名\t金額\t備註
testUser\t001\t01\tA01\t商品1\t800\t
testUser\t002\t01\tA02\t商品2\t700\t`;
      
      const results = parseOrderData(data, DEFAULT_CONFIG);
      
      expect(results[0].total).toBe(1500);
      expect(results[0].message).toContain("🎉");
    });
  });

  describe("自訂門檻設定", () => {
    it("應該根據自訂門檻判斷金額區間", () => {
      const customConfig = {
        ...DEFAULT_CONFIG,
        lowThreshold: 500,
        highThreshold: 2000,
      };
      
      // 400 元在自訂設定下應該是低於門檻
      const data1 = createMockOrderData("testUser", 400);
      const results1 = parseOrderData(data1, customConfig);
      expect(results1[0].message).toContain("⚠️");
      
      // 1000 元在自訂設定下應該是中間區間
      const data2 = createMockOrderData("testUser2", 1000);
      const results2 = parseOrderData(data2, customConfig);
      expect(results2[0].message).not.toContain("⚠️");
      expect(results2[0].message).not.toContain("🎉");
      
      // 2000 元在自訂設定下應該是高門檻
      const data3 = createMockOrderData("testUser3", 2000);
      const results3 = parseOrderData(data3, customConfig);
      expect(results3[0].message).toContain("🎉");
    });
  });
});

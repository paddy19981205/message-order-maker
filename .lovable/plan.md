

# Mobile Optimization Plan

This plan covers optimizing all pages and components for mobile devices, ensuring a comfortable experience on small screens.

## Changes Overview

### 1. Index Page Header (src/pages/Index.tsx)
- Reduce header padding on mobile
- Stack the title and action buttons vertically on small screens
- Make the title smaller on mobile (text-xl instead of text-2xl)
- Hide button text on mobile, show only icons for "History" and "Logout" buttons
- Reduce container padding

### 2. Order Results (src/components/OrderResults.tsx)
- Make summary stats use smaller text on mobile (text-2xl instead of text-3xl)
- Reduce summary section padding on mobile
- Make action buttons stack vertically or wrap better on small screens with smaller text
- Use icon-only buttons on mobile for secondary actions

### 3. Customer Card (src/components/CustomerCard.tsx)
- Stack the status selector and account info vertically on mobile
- Move the price below the account info on mobile instead of side-by-side
- Make the status Select narrower on mobile
- Ensure item details text doesn't overflow

### 4. Shared Order Page (src/pages/SharedOrder.tsx)
- Same header optimizations as Index page
- Same summary stats sizing as OrderResults
- Customer cards: stack layout vertically on mobile

### 5. Order History (src/components/OrderHistory.tsx)
- Stack session card header content vertically on mobile
- Move the price below the date/badges on mobile

### 6. Date Range Selector (src/components/DateRangeSelector.tsx)
- Already uses `flex-col sm:flex-row` -- mostly fine, minor padding adjustments

### 7. Config Panel (src/components/ConfigPanel.tsx)
- Make the threshold inputs stack vertically on mobile (grid-cols-1 on small screens)

---

## Technical Details

### src/pages/Index.tsx
- Header: Change `py-6` to `py-4 sm:py-6`
- Header flex: Add `flex-col sm:flex-row gap-3` to allow stacking
- Title: `text-xl sm:text-2xl`
- Subtitle: Hide on mobile with `hidden sm:block`
- Buttons: Use icon-only on mobile, add `sm:inline` to text spans
- Main: Change `py-8` to `py-4 sm:py-8`

### src/components/OrderResults.tsx
- Stats: `text-2xl sm:text-3xl` for numbers
- Summary padding: `p-4 sm:p-6`
- Action buttons: Add `text-xs sm:text-sm` and use icon-only on mobile for less important actions
- Status filter buttons: `text-xs` on mobile, `gap-2` instead of `gap-3`

### src/components/CustomerCard.tsx
- Header layout: Change to `flex-col sm:flex-row` for the outer flex
- Price: Move below on mobile, `text-xl sm:text-2xl`
- Status Select: `w-[110px] sm:w-[130px]`
- Inner flex (status + info): `flex-col sm:flex-row`

### src/pages/SharedOrder.tsx
- Same header pattern as Index: `py-4 sm:py-6`, `text-xl sm:text-2xl`
- Stats: `text-2xl sm:text-3xl`
- Summary padding: `p-4 sm:p-6`
- Customer card header: `flex-col sm:flex-row`
- Price: `text-xl sm:text-2xl`

### src/components/OrderHistory.tsx
- Session card header: `flex-col sm:flex-row` with gap
- Price: `text-lg sm:text-xl`, move below on mobile

### src/components/ConfigPanel.tsx
- Threshold grid: `grid-cols-1 sm:grid-cols-2`


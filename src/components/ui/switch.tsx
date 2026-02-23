import * as React from "react";
import * as SwitchPrimitives from "@radix-ui/react-switch";

import { cn } from "@/lib/utils";

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      // 基礎佈局
      "peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full",
      // 邊框與背景
      "border-2 border-transparent",
      "data-[state=checked]:bg-primary data-[state=unchecked]:bg-input",
      // 過渡動畫
      "transition-colors duration-200 ease-in-out",
      // Focus 狀態
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      // Disabled 狀態
      "disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb
      className={cn(
        // 基礎樣式
        "pointer-events-none block h-5 w-5 rounded-full bg-background",
        // 陰影（checked 時更明顯）
        "shadow-md data-[state=checked]:shadow-lg",
        // 滑動 + 微縮放效果
        "transition-all duration-200 ease-in-out",
        "data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0",
        "data-[state=checked]:scale-105",
      )}
    />
  </SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };

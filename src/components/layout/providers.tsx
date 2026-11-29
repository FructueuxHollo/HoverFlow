"use client";

import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { TooltipProvider } from "../ui/menu";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TooltipProvider delayDuration={400}>
        {children}
        <Toaster
          position="bottom-center"
          richColors
          closeButton
          offset={{ bottom: 88 }}
          mobileOffset={{ bottom: 88 }}
        />
      </TooltipProvider>
    </ThemeProvider>
  );
}

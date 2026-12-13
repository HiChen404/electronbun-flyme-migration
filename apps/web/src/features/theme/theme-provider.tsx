import { useTheme } from "@heroui/react";
import { createContext, type ReactNode, useContext } from "react";

export type ThemeMode = "system" | "light" | "dark";

interface ThemeContextValue {
  resolvedTheme: string;
  setTheme: (theme: ThemeMode) => void;
  theme: ThemeMode;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { resolvedTheme, setTheme, theme } = useTheme("system");

  return (
    <ThemeContext.Provider
      value={{
        resolvedTheme: resolvedTheme ?? "light",
        setTheme: (next) => setTheme(next),
        theme: theme as ThemeMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error("useAppTheme must be used inside ThemeProvider");
  }
  return value;
}

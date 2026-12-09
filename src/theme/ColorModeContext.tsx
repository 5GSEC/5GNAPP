import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import GlobalStyles from "@mui/material/GlobalStyles";
import { createAppTheme } from "./createAppTheme";
import { tokensToCssVars, type ColorMode } from "./tokens";

const STORAGE_KEY = "5gnapp_color_mode";

interface ColorModeValue {
  mode: ColorMode;
  isDarkMode: boolean;
  toggleColorMode: () => void;
  setMode: (mode: ColorMode) => void;
}

export const ColorModeContext = createContext<ColorModeValue>({
  mode: "dark",
  isDarkMode: true,
  toggleColorMode: () => {},
  setMode: () => {},
});

function getInitialMode(): ColorMode {
  if (typeof window === "undefined") return "dark";

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "dark" || stored === "light") return stored;
  } catch {
    // localStorage may be unavailable (private mode, etc.)
  }

  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
    return "light";
  }
  return "dark";
}

/**
 * Provides the app-wide color mode plus the MUI ThemeProvider/CssBaseline.
 * The selected mode is persisted to localStorage and defaults to the OS
 * preference on first load.
 */
export function ColorModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ColorMode>(getInitialMode);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // ignore persistence failures
    }
  }, [mode]);

  const theme = useMemo(() => createAppTheme(mode), [mode]);
  // Expose every token as a CSS variable (e.g. var(--app-bg-panel)) for .css files.
  const cssVars = useMemo(() => ({ ":root": tokensToCssVars(theme.custom) }), [theme]);

  const value = useMemo<ColorModeValue>(
    () => ({
      mode,
      isDarkMode: mode === "dark",
      toggleColorMode: () => setMode((prev) => (prev === "dark" ? "light" : "dark")),
      setMode,
    }),
    [mode],
  );

  return (
    <ColorModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <GlobalStyles styles={cssVars} />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
}

export function useColorMode() {
  return useContext(ColorModeContext);
}

export default ColorModeContext;

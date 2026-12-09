import { createTheme } from "@mui/material/styles";
import { getTokens, type AppTokens, type ColorMode } from "./tokens";

declare module "@mui/material/styles" {
  interface Theme {
    /** App design tokens for the current color mode (see tokens.ts). */
    custom: AppTokens;
  }
  interface ThemeOptions {
    custom?: AppTokens;
  }
}

/**
 * Builds the MUI theme for a given color mode.
 *
 * Tokens are mapped onto the standard MUI palette so MUI components and `sx`
 * shorthands (e.g. `color: "text.secondary"`, `variant="contained"`) follow the
 * theme automatically. The full token set is exposed as `theme.custom`.
 */
export function createAppTheme(mode: ColorMode) {
  const tokens = getTokens(mode);

  return createTheme({
    palette: {
      mode,
      primary: {
        main: tokens.primaryMain,
        // Contained buttons use primary.dark on hover.
        dark: tokens.primaryHover,
        contrastText: "#ffffff",
      },
      success: { main: tokens.success },
      error: { main: tokens.error },
      warning: { main: tokens.warning },
      divider: tokens.divider,
      background: {
        default: tokens.bgApp,
        paper: tokens.bgPanel,
      },
      text: {
        primary: tokens.textPrimary,
        secondary: tokens.textMuted,
      },
    },
    custom: tokens,
  });
}

export default createAppTheme;

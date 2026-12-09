/**
 * Design tokens for the 5GNAPP dashboard: the single source of truth for color.
 *
 * Components never pick colors or check the color mode. They read tokens:
 *   - in JSX:  `const c = useTheme().custom;` then `sx={{ color: c.textMuted }}`
 *   - in CSS:  `color: var(--app-text-muted);` (generated in ColorModeContext)
 *
 * Tokens are named by role, not by value. When adding one, prefer reusing an
 * existing role. A token set to `undefined` means "use the MUI/library default"
 * in that mode; such tokens are skipped when generating CSS variables.
 */

/** MUI default elevation shadows, used to keep light-mode surfaces unchanged. */
const MUI_ELEVATION = {
  1: "0px 2px 1px -1px rgba(0,0,0,0.2),0px 1px 1px 0px rgba(0,0,0,0.14),0px 1px 3px 0px rgba(0,0,0,0.12)",
  3: "0px 3px 3px -2px rgba(0,0,0,0.2),0px 3px 4px 0px rgba(0,0,0,0.14),0px 1px 8px 0px rgba(0,0,0,0.12)",
  8: "0px 5px 5px -3px rgba(0,0,0,0.2),0px 8px 10px 1px rgba(0,0,0,0.14),0px 3px 14px 2px rgba(0,0,0,0.12)",
} as const;

export const darkTokens = {
  // Surfaces
  bgApp: "#000a19",
  bgPanel: "#071528",
  bgSurface: "#08182d",
  bgElevated: "#0d2038",
  bgAlt: "#0a1b31",
  bgInput: "#08182d",
  bgHeaderRow: "#0d2038",
  /** Dialog footers, input bars, gutters. */
  bgSubtle: "#071528",
  /** Code / config blocks and the diff viewer. */
  bgInset: "#08182d",
  /** Table and grid bodies sitting on a panel. */
  bgTable: "#08182d",
  bgTableHeader: "#102844",
  /** Translucent dialogs and the chat window (used with backdrop blur). */
  bgOverlay: "rgba(7, 21, 40, 0.95)",
  /** Scroll areas inside overlays. */
  bgSunken: "rgba(0, 10, 25, 0.3)",
  bgHoverSubtle: "rgba(123, 161, 207, 0.08)",
  bgCodeInline: "rgba(143, 190, 245, 0.12)",
  /** Small metric chips inside dashboard cards. */
  bgMetricChip: "linear-gradient(180deg, rgba(18, 44, 78, 0.96), rgba(10, 27, 49, 0.96))",

  // Text
  textTitle: "#f3f8ff",
  textPrimary: "#dbe8f7",
  textSecondary: "#b8cce4",
  textMuted: "#9bb0c9",
  textFaint: "#9bb0c9",
  textEyebrow: "#89a4c5",
  /** Emphasized text on controls (outlined buttons, chips). */
  textStrong: "#d8eaff",
  textPlaceholder: "rgba(184, 204, 228, 0.32)" as string | undefined,
  iconDefault: "#9db8d8",
  /** Text/icons on primary buttons and gradient headers. */
  textOnPrimary: "#ffffff",
  textWarning: "#ffd27d",
  /** Hover background for icon buttons on gradient headers. */
  hoverOnPrimary: "rgba(255, 255, 255, 0.12)",

  // Brand / accent
  accent: "#8fbfff",
  accentStrong: "#8fbfff",
  primaryMain: "#234f8a",
  primaryHover: "#2f66ad",

  // Borders
  border: "rgba(123, 161, 207, 0.24)",
  divider: "rgba(143, 172, 207, 0.26)",
  /** High-contrast outline (toggles, inputs, selected bubbles). */
  borderStrong: "rgba(143, 190, 245, 0.32)",
  /** Full border declaration for panels/cards (transparent in light mode). */
  panelBorder: "1px solid rgba(123, 161, 207, 0.24)",
  /** Like panelBorder, but no border at all in light mode. */
  outlineBorder: "1px solid rgba(123, 161, 207, 0.24)",
  inputBorderHover: "#8fbfff",
  gridBorder: "rgba(123, 161, 207, 0.26)",
  gridCellBorder: "rgba(123, 161, 207, 0.16)",
  gridColumnSeparator: "rgba(143, 190, 245, 0.28)",

  // Status
  success: "#35d48b",
  warning: "#ed6c02",
  statusPending: "#f4d35e",
  error: "#ff6f87",
  neutral: "#9e9e9e",
  /** Service status dots/labels (Service Control Panel). */
  statusRunning: "#35d48b",
  statusError: "#ff6f87",
  statusInactive: "#9bb0c9",

  // Charts
  chartOk: "#35d48b",
  chartCritical: "#ff6f87",
  chartNeutral: "#9bb0c9",
  chartAxis: "#9bb0c9" as string | undefined,
  /** Severity tints behind UE icons on the topology. */
  tintCritical: "rgba(255, 0, 0, 0.25)",
  tintWarning: "rgba(255, 215, 0, 0.25)",
  tintInfo: "rgba(0, 255, 0, 0.18)",

  // Buttons
  successBtn: "#1d6b5d",
  successBtnHover: "#248270",
  dangerBtn: "#8c2f3d",
  dangerBtnHover: "#a83a4a",
  /** "Approve" style action (green in dark mode, primary in light mode). */
  confirmBtn: "#1d6b5d",
  confirmBtnHover: "#248270",
  btnOutlineBorder: "rgba(143, 190, 245, 0.58)",
  btnOutlineBg: "rgba(20, 48, 84, 0.72)",
  btnOutlineHoverBg: "rgba(35, 79, 138, 0.72)",
  btnOutlineHoverBorder: "#9dccff",
  btnOutlineHoverText: "#ffffff",
  btnDisabledBg: "rgba(143, 190, 245, 0.18)" as string | undefined,
  btnDisabledText: "rgba(219, 232, 247, 0.45)" as string | undefined,
  fabBg: "rgba(35, 79, 138, 0.92)",

  // Interaction / rows
  rowHover: "rgba(71, 137, 213, 0.14)",
  rowHoverSubtle: "rgba(71, 137, 213, 0.12)",
  rowInactiveBg: "#071528",
  rowInactiveAltBg: "#08182d",
  rowInactiveHover: "rgba(71, 137, 213, 0.10)",
  controlActiveBg: "rgba(71, 137, 213, 0.22)",

  // Chat
  chatUserBubble: "#234f8a",
  chatBotBubble: "#0d2038",

  // Diff viewer
  diffAddedBg: "rgba(53, 212, 139, 0.42)",
  diffAddedWordBg: "rgba(52, 196, 129, 0.68)",
  diffRemovedBg: "rgba(255, 111, 135, 0.44)",
  diffRemovedWordBg: "rgba(255, 111, 135, 0.72)",
  diffGutterMarker: "#5f748a",

  // Code editor (MobieXpert rules): dark in both modes
  editorBg: "#151a1e",
  editorText: "#e7e7e7",
  editorBorder: "#888888",

  // Gradients
  headerGradient: "linear-gradient(90deg, #0d2038 0%, #14345c 100%)",
  chatHeaderGradient: "linear-gradient(90deg, #071528 0%, #102844 100%)",

  // Elevation
  panelShadow: "0 10px 24px rgba(0, 0, 0, 0.34)",
  /** Table containers. */
  shadowRaised: "0 2px 10px rgba(0, 0, 0, 0.26)",
  /** Chat bubbles, config blocks. */
  shadowBubble: "0 4px 12px rgba(0, 0, 0, 0.24)",
  /** Small controls (outlined buttons). */
  shadowControl: "none",
  shadowPopover: "0 12px 32px rgba(0, 0, 0, 0.46)",
  /** Dialogs and the chat window. */
  shadowOverlay: "0 18px 48px rgba(0, 0, 0, 0.46)",
  shadowFab: "0 10px 24px rgba(0, 0, 0, 0.38)",
  shadowInset: "inset 0 1px 0 rgba(255, 255, 255, 0.04)",

  // Dashboard header chrome (status pill, icon buttons, theme toggle)
  chromeBorder: "rgba(123, 161, 207, 0.34)",
  chromeBg: "rgba(12, 28, 52, 0.92)",
  chromeText: "#b8cce4",
  chromeShadow: "0 1px 2px rgba(0, 0, 0, 0.28)",
  chromeIcon: "#8ea9c9",
  chromeIconActiveBg: "rgba(71, 137, 213, 0.24)",
  chromeIconActiveText: "#d8eaff",
  chromeIconActiveRing: "rgba(129, 180, 239, 0.34)",
  chromeHoverBorder: "rgba(148, 193, 245, 0.56)",
  chromeHoverBg: "rgba(21, 45, 78, 0.98)",
  chromeHoverText: "#e3f1ff",
  chromeHoverShadow: "0 4px 12px rgba(0, 0, 0, 0.34)",
  statusDot: "#35d48b",
  statusDotRing: "rgba(53, 212, 139, 0.18)",
  focusRing: "#77b7ff",
};

/** Light mode must define every token; only tokens typed `string | undefined` may be undefined. */
export type AppTokens = typeof darkTokens;
export type TokenName = keyof AppTokens;

export const lightTokens: AppTokens = {
  // Surfaces
  bgApp: "#f4f6f8",
  bgPanel: "#ffffff",
  bgSurface: "#f3f6fa",
  bgElevated: "#ffffff",
  bgAlt: "#f8fafd",
  bgInput: "#ffffff",
  bgHeaderRow: "#f7f9fc",
  bgSubtle: "#f8fafd",
  bgInset: "#f8fafd",
  bgTable: "#ffffff",
  bgTableHeader: "#e8f0fe",
  bgOverlay: "rgba(255, 255, 255, 0.92)",
  bgSunken: "transparent",
  bgHoverSubtle: "rgba(128, 128, 128, 0.05)",
  bgCodeInline: "rgba(17, 24, 46, 0.06)",
  bgMetricChip: "#f8fafd",

  // Text
  textTitle: "#182235",
  textPrimary: "#11182E",
  textSecondary: "#536274",
  textMuted: "#536274",
  textFaint: "#888888",
  textEyebrow: "#5a6b80",
  textStrong: "#11182E",
  textPlaceholder: undefined,
  iconDefault: "#000000",
  textOnPrimary: "#ffffff",
  textWarning: "#b26a00",
  /** Hover background for icon buttons on gradient headers. */
  hoverOnPrimary: "rgba(255, 255, 255, 0.12)",

  // Brand / accent
  accent: "#23305a",
  accentStrong: "#11182E",
  primaryMain: "#11182E",
  primaryHover: "#2d3c6b",

  // Borders
  border: "#e0e4ef",
  divider: "#d9e1ec",
  borderStrong: "#11182E",
  panelBorder: "1px solid transparent",
  outlineBorder: "none",
  inputBorderHover: "#2d3c6b",
  gridBorder: "rgba(224, 224, 224, 1)",
  gridCellBorder: "rgba(224, 224, 224, 1)",
  gridColumnSeparator: "rgba(224, 228, 239, 0.8)",

  // Status
  success: "#2e7d32",
  warning: "#ed6c02",
  statusPending: "#ECD05F",
  error: "#d32f2f",
  neutral: "#9e9e9e",
  statusRunning: "#8BA84B",
  statusError: "#641B25",
  statusInactive: "#808080",

  // Charts
  chartOk: "#6FBA5F",
  chartCritical: "#B2281D",
  chartNeutral: "#919BB0",
  chartAxis: undefined,
  tintCritical: "rgba(255, 0, 0, 0.25)",
  tintWarning: "rgba(255, 215, 0, 0.25)",
  tintInfo: "rgba(0, 255, 0, 0.18)",

  // Buttons
  successBtn: "#4E6A66",
  successBtnHover: "#435A57",
  dangerBtn: "#641B25",
  dangerBtnHover: "#56161F",
  confirmBtn: "#11182E",
  confirmBtnHover: "#2d3c6b",
  btnOutlineBorder: "#11182E",
  btnOutlineBg: "transparent",
  btnOutlineHoverBg: "#f3f6fa",
  btnOutlineHoverBorder: "#2d3c6b",
  btnOutlineHoverText: "#2d3c6b",
  btnDisabledBg: undefined,
  btnDisabledText: undefined,
  fabBg: "rgba(17, 24, 46, 0.85)",

  // Interaction / rows
  rowHover: "#e0e4ef",
  rowHoverSubtle: "#f7fbff",
  rowInactiveBg: "#f5f5f5",
  rowInactiveAltBg: "#f0f0f0",
  rowInactiveHover: "#e8e8e8",
  controlActiveBg: "rgba(25, 118, 210, 0.08)",

  // Chat
  chatUserBubble: "#23305a",
  chatBotBubble: "#f3f6fa",

  // Diff viewer
  diffAddedBg: "#e6ffed",
  diffAddedWordBg: "#acf2bd",
  diffRemovedBg: "#ffeef0",
  diffRemovedWordBg: "#fdb8c0",
  diffGutterMarker: "#212529",

  // Code editor (MobieXpert rules): dark in both modes
  editorBg: "#151a1e",
  editorText: "#e7e7e7",
  editorBorder: "#888888",

  // Gradients
  headerGradient: "linear-gradient(90deg, #11182E 60%, #2d3c6b 100%)",
  chatHeaderGradient: "linear-gradient(90deg, #11182E 60%, #2d3c6b 100%)",

  // Elevation
  panelShadow: MUI_ELEVATION[1],
  shadowRaised: "0 2px 8px rgba(35, 48, 90, 0.04)",
  shadowBubble: MUI_ELEVATION[1],
  shadowControl: MUI_ELEVATION[1],
  shadowPopover: "0 4px 12px rgba(0, 0, 0, 0.15)",
  shadowOverlay: MUI_ELEVATION[8],
  shadowFab: MUI_ELEVATION[3],
  shadowInset: "none",

  // Dashboard header chrome
  chromeBorder: "#c8d7e8",
  chromeBg: "#ffffff",
  chromeText: "#42566e",
  chromeShadow: "0 1px 2px rgba(24, 34, 53, 0.06)",
  chromeIcon: "#617287",
  chromeIconActiveBg: "#edf4fb",
  chromeIconActiveText: "#1f5f92",
  chromeIconActiveRing: "#d5e3f1",
  chromeHoverBorder: "#9fb8d3",
  chromeHoverBg: "#f7fbff",
  chromeHoverText: "#1f5f92",
  chromeHoverShadow: "0 3px 8px rgba(24, 34, 53, 0.1)",
  statusDot: "#18a058",
  statusDotRing: "rgba(24, 160, 88, 0.14)",
  focusRing: "#337ab7",
};

export type ColorMode = "dark" | "light";

/** Returns the resolved token set for a given color mode. */
export function getTokens(mode: ColorMode): AppTokens {
  return mode === "light" ? lightTokens : darkTokens;
}

/** "bgPanel" -> "--app-bg-panel" */
export const cssVarName = (token: string) =>
  `--app-${token.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`)}`;

/** CSS custom properties for every defined token, for use in .css files. */
export function tokensToCssVars(tokens: AppTokens): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [name, value] of Object.entries(tokens)) {
    if (value !== undefined) vars[cssVarName(name)] = value;
  }
  return vars;
}

export default getTokens;

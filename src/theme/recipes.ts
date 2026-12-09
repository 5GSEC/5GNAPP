/**
 * Shared style recipes for patterns repeated across components.
 *
 * Each recipe takes the MUI theme and returns an `sx`-compatible object (or a
 * library styles object). This is the only place outside the theme itself
 * that may branch on the color mode.
 *
 * Usage: `sx={{ ...panelSx(theme), width: "100%" }}`
 */
import type { ComponentProps } from "react";
import type { Theme } from "@mui/material/styles";
import type DiffViewer from "react-diff-viewer-continued";

type DiffViewerStyles = NonNullable<ComponentProps<typeof DiffViewer>["styles"]>;

/** Card/panel surface: background, text color, border and shadow. */
export const panelSx = ({ custom: c }: Theme) => ({
  backgroundColor: c.bgPanel,
  color: c.textPrimary,
  border: c.panelBorder,
  boxShadow: c.panelShadow,
});

/** Secondary outlined button (e.g. Refresh). */
export const outlinedButtonSx = ({ custom: c }: Theme) => ({
  borderColor: c.btnOutlineBorder,
  color: c.textStrong,
  backgroundColor: c.btnOutlineBg,
  "& .MuiSvgIcon-root": { color: c.textStrong },
  "&:hover": {
    backgroundColor: c.btnOutlineHoverBg,
    borderColor: c.btnOutlineHoverBorder,
    color: c.btnOutlineHoverText,
    "& .MuiSvgIcon-root": { color: c.btnOutlineHoverText },
  },
});

/** Translucent overlay surface for dialogs and the chat window. */
export const overlaySx = ({ custom: c }: Theme) => ({
  background: c.bgOverlay,
  border: `1px solid ${c.border}`,
  boxShadow: c.shadowOverlay,
});

/** Outlined input border colors (rest / hover / focused). */
export const outlinedInputSx = ({ custom: c }: Theme) => ({
  "& .MuiOutlinedInput-notchedOutline": { borderColor: c.borderStrong },
  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: c.inputBorderHover },
  "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: c.accentStrong },
});

/** `styles` prop for react-diff-viewer-continued. */
export const diffViewerStyles = (theme: Theme): DiffViewerStyles => {
  const c = theme.custom;
  const isDark = theme.palette.mode === "dark";
  return {
    variables: {
      light: {
        diffViewerBackground: c.bgInset,
        diffViewerColor: c.textPrimary,
        addedBackground: c.diffAddedBg,
        addedColor: c.textPrimary,
        addedGutterColor: c.diffGutterMarker,
        removedBackground: c.diffRemovedBg,
        removedColor: c.textPrimary,
        removedGutterColor: c.diffGutterMarker,
        wordAddedBackground: c.diffAddedWordBg,
        wordRemovedBackground: c.diffRemovedWordBg,
        gutterBackground: c.bgSubtle,
        gutterColor: c.textMuted,
        codeFoldGutterBackground: c.bgSubtle,
        codeFoldBackground: c.bgHeaderRow,
        emptyLineBackground: c.bgInset,
      },
    },
    diffContainer: { tableLayout: "fixed", width: "100%" },
    splitView: { width: "100%" },
    line: { width: "100%" },
    contentText: {
      color: c.textPrimary,
      overflowWrap: "anywhere",
      whiteSpace: "pre-wrap",
      wordBreak: "break-word",
    },
    content: {
      backgroundColor: c.bgInset,
      maxWidth: 0,
      overflow: "hidden",
      width: "calc(50% - 24px)",
    },
    lineNumber: {
      minWidth: "24px",
      width: "24px",
      padding: "0 4px",
      fontSize: 12,
      color: c.textMuted,
    },
    gutter: { minWidth: "24px", width: "24px", padding: "0 4px", backgroundColor: c.bgSubtle },
    emptyGutter: { backgroundColor: c.bgSubtle },
    emptyLine: { backgroundColor: c.bgInset },
    // Dark mode flattens the +/- marker column; light mode keeps the viewer default.
    marker: isDark ? { backgroundColor: c.bgInset } : {},
  };
};

import { Box, ButtonBase, useTheme, type SxProps, type Theme } from "@mui/material";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import HelpOutlineOutlinedIcon from "@mui/icons-material/HelpOutlineOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";

import { useColorMode } from "../../theme/ColorModeContext";

/** Live-status chip, shortcuts and the light/dark switch in the dashboard header. */
export function DashboardActions() {
  const c = useTheme().custom;
  const { isDarkMode, toggleColorMode } = useColorMode();

  const chrome: SxProps<Theme> = {
    border: `1px solid ${c.chromeBorder}`,
    background: c.chromeBg,
    color: c.chromeText,
    boxShadow: c.chromeShadow,
    transition:
      "background-color 140ms ease, border-color 140ms ease, color 140ms ease, box-shadow 140ms ease, transform 140ms ease",
    "&:hover": {
      borderColor: c.chromeHoverBorder,
      background: c.chromeHoverBg,
      color: c.chromeHoverText,
      boxShadow: c.chromeHoverShadow,
    },
    "&:active": { transform: "translateY(1px)", boxShadow: "0 1px 2px rgba(24, 34, 53, 0.08)" },
    "&.Mui-focusVisible": { outline: `2px solid ${c.focusRing}`, outlineOffset: 2 },
  };
  const squareButton: SxProps<Theme> = { ...chrome, width: 34, height: 34, borderRadius: "6px" };
  const toggleIcon = (active: boolean): SxProps<Theme> => ({
    width: 18,
    height: 18,
    p: "4px",
    borderRadius: 999,
    boxSizing: "content-box",
    color: active ? c.chromeIconActiveText : c.chromeIcon,
    background: active ? c.chromeIconActiveBg : "transparent",
    boxShadow: active ? `inset 0 0 0 1px ${c.chromeIconActiveRing}` : "none",
  });

  return (
    <Box
      aria-label="Dashboard actions"
      sx={{
        flex: "0 0 auto",
        display: "flex",
        alignItems: "center",
        gap: 1,
        flexWrap: { xs: "wrap", md: "nowrap" },
      }}
    >
      <Box
        component="span"
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: 1,
          minHeight: 30,
          px: 1.5,
          border: `1px solid ${c.chromeBorder}`,
          borderRadius: "6px",
          background: c.chromeBg,
          color: c.chromeText,
          fontSize: "0.78rem",
          fontWeight: 650,
          lineHeight: 1,
          boxShadow: c.chromeShadow,
          "&::before": {
            content: '""',
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: c.statusDot,
            boxShadow: `0 0 0 3px ${c.statusDotRing}`,
          },
        }}
      >
        Live RAN telemetry
      </Box>
      <ButtonBase aria-label="Notifications" title="Notifications" sx={squareButton}>
        <NotificationsNoneOutlinedIcon fontSize="small" />
      </ButtonBase>
      <ButtonBase aria-label="FAQ and support" title="FAQ and support" sx={squareButton}>
        <HelpOutlineOutlinedIcon fontSize="small" />
      </ButtonBase>
      <ButtonBase
        aria-label="Switch color mode"
        aria-pressed={isDarkMode}
        title="Switch color mode"
        onClick={toggleColorMode}
        sx={{ ...chrome, height: 34, p: "3px", gap: "2px", borderRadius: 999 }}
      >
        <LightModeOutlinedIcon sx={toggleIcon(!isDarkMode)} />
        <DarkModeOutlinedIcon sx={toggleIcon(isDarkMode)} />
      </ButtonBase>
      <ButtonBase aria-label="User profile" title="User profile" sx={squareButton}>
        <AccountCircleOutlinedIcon fontSize="small" />
      </ButtonBase>
    </Box>
  );
}

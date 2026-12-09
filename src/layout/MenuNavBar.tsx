import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Box } from "@mui/material";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import HomeIcon from "@mui/icons-material/Home";
import PersonIcon from "@mui/icons-material/Person";
import SettingsIcon from "@mui/icons-material/Settings";
import SettingsSuggestIcon from "@mui/icons-material/SettingsSuggest";

import { darkTokens as t } from "../theme/tokens";
import logo from "./assets/SE-RAN-icon-3D-wide.png";

// The sidebar is always dark, whatever the color mode.
const PANEL_BORDER = "1px solid rgba(143, 190, 245, 0.18)";
const PANEL_SHADOW = "0 8px 22px rgba(0, 0, 0, 0.32)";

/* Decorative "network" texture under the menu. */
const TEXTURE = {
  backgroundColor: t.bgPanel,
  backgroundImage: `
    radial-gradient(circle at 16% 42%, rgba(37, 165, 255, 0.95) 0 2px, transparent 3px),
    radial-gradient(circle at 42% 30%, rgba(37, 165, 255, 0.75) 0 2px, transparent 3px),
    radial-gradient(circle at 72% 54%, rgba(37, 165, 255, 0.65) 0 2px, transparent 3px),
    radial-gradient(circle at 28% 70%, rgba(37, 165, 255, 0.75) 0 2px, transparent 3px),
    linear-gradient(30deg, transparent 0 47%, rgba(86, 154, 210, 0.16) 48% 52%, transparent 53%),
    linear-gradient(150deg, transparent 0 47%, rgba(86, 154, 210, 0.13) 48% 52%, transparent 53%),
    linear-gradient(90deg, transparent 0 47%, rgba(86, 154, 210, 0.10) 48% 52%, transparent 53%),
    radial-gradient(circle at 50% 38%, rgba(28, 118, 205, 0.18), transparent 44%)
  `,
  backgroundSize:
    "92px 92px, 110px 110px, 120px 120px, 96px 96px, 64px 56px, 64px 56px, 64px 56px, 100% 100%",
};

interface NavItemProps {
  to: string;
  active: boolean;
  icon?: React.ReactNode;
  /** Indented second-level item. */
  sub?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

function NavItem({ to, active, icon, sub = false, onClick, children }: NavItemProps) {
  return (
    <Box component="li" sx={{ my: "10px", ml: sub ? "18px" : 0 }}>
      <Box
        component={Link}
        to={to}
        onClick={onClick}
        aria-current={active ? "page" : undefined}
        sx={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          minHeight: sub ? 32 : 36,
          px: "10px",
          pl: sub ? "14px" : "10px",
          borderRadius: "6px",
          color: sub ? t.textMuted : t.textSecondary,
          fontSize: sub ? "0.88rem" : "0.94rem",
          fontWeight: 600,
          lineHeight: 1.2,
          textDecoration: "none",
          transition: "background-color 140ms ease, color 140ms ease",
          ...(active && {
            backgroundColor: "rgba(143, 190, 245, 0.14)",
            boxShadow: `inset 3px 0 0 ${t.accent}`,
            color: t.textTitle,
            fontWeight: 750,
          }),
        }}
      >
        {icon}
        {children}
      </Box>
    </Box>
  );
}

/** Left navigation: pages, the xApps submenu and the signed-in user. */
export default function MenuNavBar() {
  const { pathname } = useLocation();
  const inXapps = pathname.startsWith("/xapps");
  const [xAppsOpen, setXAppsOpen] = useState(inXapps);

  // Open the submenu whenever we navigate to an /xapps page.
  useEffect(() => {
    if (inXapps) setXAppsOpen(true);
  }, [inXapps]);

  const iconSx = { fontSize: 18 };
  const item = (to: string, label: string, icon: React.ReactNode) => (
    <NavItem to={to} active={pathname === to} icon={icon}>
      {label}
    </NavItem>
  );

  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        width: 200,
        height: "100vh",
        position: "sticky",
        top: 0,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        boxSizing: "border-box",
        backgroundColor: t.bgPanel,
        boxShadow: PANEL_SHADOW,
        border: PANEL_BORDER,
      }}
    >
      <Box sx={{ display: "flex", flex: 1, flexDirection: "column", minHeight: 0, p: "10px" }}>
        <Box sx={{ textAlign: "center", mb: "20px" }}>
          <Box component="img" src={logo} alt="SE-RAN" sx={{ width: 180, mb: "10px" }} />
        </Box>

        <Box
          component="ul"
          sx={{
            listStyleType: "none",
            p: 0,
            m: 0,
            flex: "0 0 auto",
            color: t.textSecondary,
            fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          }}
        >
          {item("/dashboard", "Dashboard", <HomeIcon sx={iconSx} />)}
          {item("/issues", "Issues", <ErrorIcon sx={iconSx} />)}
          {item("/profile", "Profile", <PersonIcon sx={iconSx} />)}
          {item("/compliance", "Compliance", <CheckCircleIcon sx={iconSx} />)}

          <NavItem
            to="/xapps"
            active={inXapps}
            icon={<SettingsSuggestIcon sx={iconSx} />}
            onClick={() => setXAppsOpen((prev) => !prev)}
          >
            <Box component="span" sx={{ flex: 1 }}>
              xApps
            </Box>
            {xAppsOpen ? (
              <ExpandLessIcon sx={{ fontSize: 16 }} />
            ) : (
              <ExpandMoreIcon sx={{ fontSize: 16 }} />
            )}
          </NavItem>
          {xAppsOpen && (
            <>
              <NavItem to="/xapps/mobiexpert" active={pathname === "/xapps/mobiexpert"} sub>
                MobieXpert
              </NavItem>
              <NavItem to="/xapps/mobillm" active={pathname === "/xapps/mobillm"} sub>
                MobiLLM
              </NavItem>
            </>
          )}

          {item("/settings", "Settings", <SettingsIcon sx={iconSx} />)}
        </Box>

        <Box
          aria-hidden
          sx={{ flex: 1, minHeight: 80, m: "20px -10px 0", opacity: 0.92, ...TEXTURE }}
        />
      </Box>

      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          p: "14px 12px",
          background: "linear-gradient(180deg, rgba(9, 28, 50, 0.98), rgba(5, 16, 31, 0.98))",
          borderTop: PANEL_BORDER,
          boxShadow: PANEL_SHADOW,
          color: t.textTitle,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flex: "0 0 auto",
            width: 42,
            height: 42,
            borderRadius: "50%",
            background: "radial-gradient(circle at 35% 25%, #2ae4ff, #2464d8 72%)",
            border: "2px solid #4fd0ff",
            boxShadow: "0 0 0 3px rgba(79, 208, 255, 0.16), 0 0 18px rgba(79, 208, 255, 0.38)",
          }}
        >
          <AccountCircleIcon sx={{ fontSize: 36, color: "#06172b" }} />
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Box sx={{ color: t.textTitle, fontSize: "0.78rem", fontWeight: 750, lineHeight: 1.25 }}>
            System Admin
          </Box>
          <Box sx={{ color: t.textMuted, fontSize: "0.66rem", fontWeight: 650, mt: "4px" }}>
            Super Admin
          </Box>
        </Box>
        <ExpandMoreIcon sx={{ fontSize: 18, color: t.textMuted }} />
      </Box>
    </Box>
  );
}

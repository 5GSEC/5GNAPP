import { useEffect, useRef } from "react";
import { Box, Button, IconButton, Paper, Slide, Typography, useTheme } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import ReactMarkdown from "react-markdown";

import * as recipes from "../../../theme/recipes";
import { useEventAnalysis } from "../analysis/useEventAnalysis";
import type { EventRow } from "../eventRows";
import { actionButtonSx } from "./styles";

interface InsightPanelProps {
  open: boolean;
  event: EventRow | null;
  onClose: () => void;
  /** Opens the config review dialog for an interrupted analysis. */
  onReview: () => void;
}

/** Slide-out panel showing MobiLLM's analysis of one event. */
export function InsightPanel({ open, event, onClose, onReview }: InsightPanelProps) {
  const theme = useTheme();
  const c = theme.custom;
  const { analysis, analyze } = useEventAnalysis(event);

  // Start (or reuse) the analysis when the panel opens or the event changes.
  // Deliberately not re-run on every analysis update: after an error, a retry
  // happens on the next open (or via Regenerate), not in a loop.
  const analyzeRef = useRef(analyze);
  analyzeRef.current = analyze;
  const eventId = event?.id;
  useEffect(() => {
    if (open && eventId !== undefined) analyzeRef.current();
  }, [open, eventId]);

  return (
    <Slide direction="left" in={open} mountOnEnter unmountOnExit>
      <Paper
        elevation={8}
        sx={{
          position: "fixed",
          top: 80,
          right: 32,
          width: 800,
          maxWidth: "90vw",
          height: 600,
          display: "flex",
          flexDirection: "column",
          borderRadius: 4,
          ...recipes.overlaySx(theme),
          backdropFilter: "blur(8px)",
          resize: "both",
          overflow: "auto",
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: c.headerGradient,
            color: c.textOnPrimary,
            px: 2,
            py: 1.2,
            borderBottom: `1px solid ${c.border}`,
          }}
        >
          <SmartToyIcon sx={{ fontSize: 28 }} />
          <Typography variant="subtitle1" fontWeight="bold">
            MobiLLM Insight
          </Typography>
          <IconButton
            size="small"
            aria-label="Close insight"
            onClick={onClose}
            sx={{ color: c.textOnPrimary, "&:hover": { backgroundColor: c.hoverOnPrimary } }}
          >
            <CloseIcon />
          </IconButton>
        </Box>

        <Box
          sx={{
            flex: 1,
            p: 2,
            overflowY: "auto",
            backgroundColor: c.bgSunken,
            color: c.textPrimary,
          }}
        >
          {!event && <Typography>No data selected.</Typography>}
          {event && (!analysis || analysis.status === "loading") && (
            <Typography sx={{ color: c.textMuted }}>MobiLLM is analyzing the event...</Typography>
          )}
          {event && analysis?.status === "error" && (
            <Typography color="error">Error: {analysis.error}</Typography>
          )}
          {event && analysis?.status === "done" && (
            <>
              <Box
                sx={{
                  fontSize: 15,
                  lineHeight: 1.55,
                  "& p": { marginTop: 0 },
                  "& h1, & h2, & h3, & strong": { color: c.textTitle },
                  "& strong": { fontWeight: "bold" },
                  "& ul, & ol": { paddingLeft: 3 },
                  "& code": {
                    backgroundColor: c.bgCodeInline,
                    borderRadius: "4px",
                    color: c.textStrong,
                    padding: "1px 4px",
                  },
                }}
              >
                <ReactMarkdown>{analysis.output}</ReactMarkdown>
              </Box>
              {analysis.interrupted && (
                <Button variant="contained" sx={{ ...actionButtonSx, ml: 2 }} onClick={onReview}>
                  Review Actions
                </Button>
              )}
            </>
          )}
        </Box>

        <Box
          sx={{
            p: 1,
            borderTop: `1px solid ${c.border}`,
            textAlign: "right",
            backgroundColor: c.bgSubtle,
          }}
        >
          <Button
            variant="outlined"
            disabled={!event}
            onClick={() => analyze({ force: true })}
            sx={{
              ...recipes.outlinedButtonSx(theme),
              ...actionButtonSx,
              boxShadow: c.shadowControl,
              mr: 1,
            }}
          >
            Regenerate
          </Button>
          <Button variant="contained" sx={actionButtonSx} onClick={onClose}>
            Close
          </Button>
        </Box>
      </Paper>
    </Slide>
  );
}

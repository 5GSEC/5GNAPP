import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import InfoIcon from "@mui/icons-material/Info";
import DiffViewer from "react-diff-viewer-continued";

import * as recipes from "../../../theme/recipes";
import { useEventAnalysis } from "../analysis/useEventAnalysis";
import { configToText, outcomeKind, type EventRow } from "../eventRows";
import { actionButtonSx } from "./styles";

const DEFAULT_PROMPT =
  "Please review and edit the proposed RAN configuration below. Approve to apply, or deny to reject the changes.";

const OUTCOME_ICONS = {
  error: <ErrorIcon color="error" sx={{ mr: 1, fontSize: 32 }} />,
  success: <CheckCircleIcon color="success" sx={{ mr: 1, fontSize: 32 }} />,
  info: <InfoIcon color="primary" sx={{ mr: 1, fontSize: 32 }} />,
};

interface ReviewDialogProps {
  open: boolean;
  event: EventRow | null;
  onClose: () => void;
}

/** Review MobiLLM's proposed RAN config change: edit or diff it, then deny or approve. */
export function ReviewDialog({ open, event, onClose }: ReviewDialogProps) {
  const theme = useTheme();
  const c = theme.custom;
  const { analysis, deny, approve } = useEventAnalysis(event);
  const [editableConfig, setEditableConfig] = useState("");
  const [showDiff, setShowDiff] = useState(false);

  // Start from the agent's proposed config each time the dialog opens.
  const proposedConfig = configToText(analysis?.updatedConfig);
  useEffect(() => {
    if (open) setEditableConfig(proposedConfig);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only reset on open
  }, [open]);

  const running = analysis?.actionRunning ?? false;
  const outcome = analysis?.actionOutcome;
  const reviewing = !running && outcome === undefined;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      PaperProps={{
        sx: {
          width: "75vw",
          maxWidth: "75vw",
          borderRadius: 4,
          ...recipes.overlaySx(theme),
          backdropFilter: "blur(8px)",
        },
      }}
    >
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          borderBottom: `1px solid ${c.border}`,
          color: c.textTitle,
          fontSize: 24,
          fontWeight: 750,
        }}
      >
        <AutoAwesomeIcon sx={{ color: c.accentStrong, fontSize: 32, mr: 1 }} />
        RAN Configuration Update Review
      </DialogTitle>

      {reviewing && (
        <Typography sx={{ px: 3, py: 1, color: c.textMuted }}>
          {analysis?.interruptPrompt || DEFAULT_PROMPT}
        </Typography>
      )}

      <DialogContent sx={{ backgroundColor: c.bgSunken, color: c.textPrimary }}>
        {running && (
          <Box
            sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 120 }}
          >
            <Typography sx={{ color: c.textMuted, mr: 2 }}>
              Executing actions...You may exit this dialog now and check the results later.
            </Typography>
            <CircularProgress size={32} sx={{ color: c.accentStrong }} />
          </Box>
        )}

        {!running && outcome !== undefined && (
          <Box sx={{ p: 2 }}>
            <Typography
              variant="h5"
              sx={{
                color: c.textTitle,
                fontWeight: "bold",
                mb: 2,
                display: "flex",
                alignItems: "center",
              }}
            >
              {OUTCOME_ICONS[outcomeKind(outcome)]}
              Action Outcome
            </Typography>
            <Typography sx={{ whiteSpace: "pre-line", fontSize: 18 }}>{outcome}</Typography>
          </Box>
        )}

        {reviewing && (
          <>
            {analysis?.actionError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Action failed: {analysis.actionError}
              </Alert>
            )}
            <Button variant="contained" sx={actionButtonSx} onClick={() => setShowDiff((v) => !v)}>
              {showDiff ? "Switch to Edit View" : "Show Diff"}
            </Button>
            {showDiff ? (
              <Box
                sx={{
                  border: `1px solid ${c.border}`,
                  borderRadius: 2,
                  background: c.bgInset,
                  p: 2,
                  my: 2,
                  boxShadow: c.shadowBubble,
                }}
              >
                <Box sx={{ display: "flex", gap: 2, mb: 1 }}>
                  {["Original Config", "Updated Config"].map((label) => (
                    <Typography
                      key={label}
                      variant="subtitle2"
                      sx={{ color: c.accent, flex: 1, fontWeight: 600 }}
                    >
                      {label}
                    </Typography>
                  ))}
                </Box>
                <DiffViewer
                  oldValue={configToText(analysis?.originalConfig)}
                  newValue={proposedConfig}
                  splitView
                  showDiffOnly={false}
                  styles={recipes.diffViewerStyles(theme)}
                />
              </Box>
            ) : (
              <TextField
                label="Updated RAN Config"
                multiline
                minRows={8}
                maxRows={20}
                fullWidth
                value={editableConfig}
                onChange={(e) => setEditableConfig(e.target.value)}
                sx={{
                  mt: 2,
                  "& .MuiInputLabel-root": { color: c.textMuted },
                  "& .MuiInputLabel-root.Mui-focused": { color: c.accentStrong },
                  "& .MuiOutlinedInput-root": {
                    backgroundColor: c.bgInput,
                    color: c.textPrimary,
                    fontFamily: "monospace",
                    "& fieldset": { borderColor: c.border },
                    "&:hover fieldset": { borderColor: c.inputBorderHover },
                    "&.Mui-focused fieldset": { borderColor: c.accentStrong },
                  },
                }}
              />
            )}
          </>
        )}
      </DialogContent>

      {reviewing && (
        <DialogActions
          sx={{ backgroundColor: c.bgSubtle, borderTop: `1px solid ${c.border}`, px: 3, py: 2 }}
        >
          <Button
            variant="contained"
            onClick={deny}
            sx={{
              ...actionButtonSx,
              backgroundColor: c.dangerBtn,
              "&:hover": { backgroundColor: c.dangerBtnHover },
            }}
          >
            Deny
          </Button>
          <Button
            variant="contained"
            sx={actionButtonSx}
            onClick={() => approve(editableConfig, { reboot: false })}
          >
            Approve (No Reboot)
          </Button>
          <Button
            variant="contained"
            onClick={() => approve(editableConfig, { reboot: true })}
            sx={{
              ...actionButtonSx,
              backgroundColor: c.confirmBtn,
              "&:hover": { backgroundColor: c.confirmBtnHover },
            }}
          >
            Approve and Reboot RAN
          </Button>
        </DialogActions>
      )}
    </Dialog>
  );
}

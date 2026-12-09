import { useState } from "react";
import { Alert, Box, Button, Typography, useTheme } from "@mui/material";

import { ApiError, useRules, useSaveRules, useXappAction } from "../../api";
import PageHeader from "../../layout/PageHeader";
import { useFlashMessage } from "../../shared/hooks/useFlashMessage";

type Outcome = { severity: "success" | "error"; text: string };

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Edit MobieXpert's P-Best detection rules (rules.pbest) and redeploy the xApp. */
export default function MobieXpertPage() {
  const c = useTheme().custom;
  const rules = useRules();
  const saveRules = useSaveRules();
  const xappAction = useXappAction();
  // null until the user edits, so a reload shows the latest saved rules.
  const [draft, setDraft] = useState<string | null>(null);
  const saveOutcome = useFlashMessage<Outcome>();
  const deployOutcome = useFlashMessage<Outcome>();
  const text = draft ?? rules.data ?? "";

  const handleSave = async () => {
    saveOutcome.clear();
    try {
      await saveRules.mutateAsync(text);
      setDraft(null);
      saveOutcome.show({ severity: "success", text: "Saved!" });
    } catch (e) {
      saveOutcome.show({ severity: "error", text: errorText(e) }, { persistent: true });
    }
  };

  const handleDeploy = async () => {
    deployOutcome.clear();
    try {
      await xappAction.mutateAsync({ action: "deploy", xappName: "MobieXpert xApp" });
      deployOutcome.show({ severity: "success", text: "MobieXpert xApp deployed successfully!" });
    } catch (e) {
      deployOutcome.show(
        { severity: "error", text: `Deploy failed: ${errorText(e)}` },
        { persistent: true },
      );
    }
  };

  // The backend sends a hint with the 404 when the xApp hasn't been built yet.
  const loadError = rules.error;
  const hint =
    loadError instanceof ApiError
      ? (loadError.body?.hint ??
        (loadError.status === 404 ? "Have you built the xApp yet?" : undefined))
      : undefined;

  return (
    <Box sx={{ p: 3, width: "80%" }}>
      <PageHeader title="MobieXpert xApp Settings" />

      {loadError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          Failed to load rules.pbest: {loadError.message}
          {hint && (
            <Typography variant="body2" sx={{ color: c.textWarning, mt: 0.5 }}>
              Hint: {hint}
            </Typography>
          )}
        </Alert>
      )}

      <Box sx={{ pt: 2.5 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: "bold" }}>
          P-Best Rule Editor
        </Typography>

        {rules.isPending ? (
          <Typography variant="body2" color="text.secondary">
            Loading file…
          </Typography>
        ) : loadError ? (
          <Typography variant="body2" color="text.secondary">
            Cannot edit until the file is available.
          </Typography>
        ) : (
          <>
            <Box
              component="textarea"
              aria-label="rules.pbest"
              value={text}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDraft(e.target.value)}
              sx={{
                width: "100%",
                height: 400,
                fontFamily: "monospace",
                fontSize: 14,
                p: 2.5,
                borderRadius: "6px",
                border: `1px solid ${c.editorBorder}`,
                background: c.editorBg,
                color: c.editorText,
                boxSizing: "border-box",
                resize: "both",
              }}
            />
            <Box sx={{ mt: 1, display: "flex", alignItems: "center", gap: 2 }}>
              <Button
                variant="contained"
                size="small"
                onClick={handleSave}
                disabled={saveRules.isPending}
                sx={{ fontSize: "0.75rem", px: 3, py: 1 }}
              >
                {saveRules.isPending ? "Saving…" : "Save"}
              </Button>
              <Button
                variant="contained"
                size="small"
                onClick={handleDeploy}
                disabled={xappAction.isPending}
                sx={{
                  fontSize: "0.75rem",
                  px: 3,
                  py: 1,
                  backgroundColor: c.successBtn,
                  color: c.textOnPrimary,
                  "&:hover": { backgroundColor: c.successBtnHover },
                }}
              >
                {xappAction.isPending ? "Deploying…" : "Deploy"}
              </Button>
              {[saveOutcome.message, deployOutcome.message].map(
                (outcome, i) =>
                  outcome && (
                    <Typography
                      key={i}
                      variant="body2"
                      role="status"
                      sx={{ color: outcome.severity === "error" ? c.error : c.textPrimary }}
                    >
                      {outcome.severity === "success" ? "✅" : "❌"} {outcome.text}
                    </Typography>
                  ),
              )}
            </Box>
          </>
        )}
      </Box>
    </Box>
  );
}

import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  useTheme,
} from "@mui/material";

import { useLLMConfig, useLLMModels, useSaveLLMConfig } from "../../api";
import PageHeader from "../../layout/PageHeader";

/**
 * API key and model for the MobiLLM agent. Models are listed by the backend
 * using the saved key, so the first setup is: enter key → Save → pick model → Save.
 */
export default function MobiLLMPage() {
  const c = useTheme().custom;
  const config = useLLMConfig();
  const saveConfig = useSaveLLMConfig();
  const models = useLLMModels(Boolean(config.data?.api_key));
  // Edits stay null until the user types, so the saved config shows through.
  const [apiKeyDraft, setApiKeyDraft] = useState<string | null>(null);
  const [modelDraft, setModelDraft] = useState<string | null>(null);
  const apiKey = apiKeyDraft ?? config.data?.api_key ?? "";
  const model = modelDraft ?? config.data?.model ?? "";

  const modelList = models.data?.models ?? [];
  // Keep the saved model selectable even if the list doesn't include it.
  const options =
    model && modelList.length > 0 && !modelList.includes(model) ? [model, ...modelList] : modelList;

  const handleSave = () => {
    saveConfig.mutate(
      { api_key: apiKey, model },
      {
        onSuccess: () => {
          setApiKeyDraft(null);
          setModelDraft(null);
        },
      },
    );
  };

  const outlineSx = {
    "& .MuiOutlinedInput-notchedOutline": { borderColor: c.border },
    "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline, &.Mui-focused .MuiOutlinedInput-notchedOutline":
      { borderColor: c.accentStrong, borderWidth: 2 },
  };
  const labelSx = { color: c.textPrimary, "&.Mui-focused": { color: c.accentStrong } };

  return (
    <Box sx={{ p: 3 }}>
      <PageHeader title="MobiLLM API Settings" />

      <Box sx={{ maxWidth: 420, mt: 3 }}>
        {config.isError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            Could not load the current settings: {config.error.message}
          </Alert>
        )}

        <TextField
          id="api-key"
          type="password"
          label="API Key"
          value={apiKey}
          onChange={(e) => setApiKeyDraft(e.target.value)}
          placeholder="Enter your API key"
          fullWidth
          sx={{ ...outlineSx, mb: 2 }}
          slotProps={{ inputLabel: { sx: labelSx } }}
        />

        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel id="model-label" sx={labelSx}>
            Model
          </InputLabel>
          <Select
            labelId="model-label"
            id="model"
            value={options.length > 0 ? model : ""}
            label="Model"
            onChange={(e) => setModelDraft(e.target.value)}
            disabled={options.length === 0}
            sx={outlineSx}
          >
            {options.length === 0 ? (
              <MenuItem value="">
                {models.isFetching ? "Loading models…" : "No models available"}
              </MenuItem>
            ) : (
              options.map((m) => (
                <MenuItem key={m} value={m}>
                  {m}
                </MenuItem>
              ))
            )}
          </Select>
        </FormControl>
        {models.isError && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            Could not list models: {models.error.message}
          </Alert>
        )}

        <Button
          variant="contained"
          onClick={handleSave}
          disabled={saveConfig.isPending}
          sx={{ px: 3, py: 1, mt: 1 }}
        >
          Save Settings
        </Button>

        {saveConfig.isSuccess && (
          <Alert severity="success" sx={{ mt: 2 }}>
            Settings saved
          </Alert>
        )}
        {saveConfig.isError && (
          <Alert severity="error" sx={{ mt: 2 }}>
            Save failed: {saveConfig.error.message}
          </Alert>
        )}
      </Box>
    </Box>
  );
}

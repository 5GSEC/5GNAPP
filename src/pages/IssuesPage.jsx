import React, { useState, useEffect, useContext } from "react";
import { DataGrid } from "@mui/x-data-grid";
import {
  Typography, Grid, Card, CardContent, FormControl, InputAdornment, OutlinedInput, Button,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField
} from "@mui/material";
import { Paper, Slide, IconButton, Box, CircularProgress, useTheme } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { Warning, Error, Info, SearchRounded as SearchRoundedIcon } from "@mui/icons-material";
import { fetchSdlEventData, sendLLMResumeCommand, fetchSecurityAnalysis } from "../backend/fetchUserData";
import SmartToyIcon from '@mui/icons-material/SmartToy';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ReactMarkdown from 'react-markdown';
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import InfoIcon from "@mui/icons-material/Info";
import DiffViewer from 'react-diff-viewer-continued';
import { GenAIContext } from "../contexts/GenAIContext";
import { parseTimestamp } from "../utils/time";
import PageHeader from "../components/PageHeader";
import * as recipes from "../theme/recipes";

// Function to build prompt template for genAI threat analysis
// const buildGenAIPrompt = (row) => `
// You are a cybersecurity expert focused on 5G network security. 
// Analyze the following event which is either an abnormal event or an attack event. 
// Provide the following information.
// 1. An explanation of the threat or anomaly beyond the given description, combine the analysis using the event data and associated MobiFlow data of the UE.
// 2. Based on the analysis report, try to classify the identified threats using the MiTRE fight techniques. For the output, please provide the MiTRE Fight technique ID (such as "FGT1588") that you believe the threat or anomaly belongs to.
// 3. If you have classified the threat or anomaly into a specific MiTRE Fight technique, report the corresponding mitigations in that MiTRE Fight technique.


// Event Details:
// - Source: ${row.source}
// - Name: ${row.name}
// - Cell ID: ${row.cellID}
// - UE ID: ${row.ueID}
// - Time: ${row.time}
// - Severity: ${row.severity}
// - Description: ${row.description}
// `;

const buildGenAIPrompt = (row) => `
Event Details:
- Source: ${row.source}
- Name: ${row.name}
- Cell ID: ${row.cellID}
- UE ID: ${row.ueID}
- Time: ${row.time}
- Severity: ${row.severity}
- Description: ${row.description}
`;

async function fetchEvents(setEvent) {
  try {
    const sdlEventData = await fetchSdlEventData();
    setEvent(sdlEventData);
  } catch (error) {
    console.error('Error fetching data:', error);
  }
}

function IssuesPage() {
  const theme = useTheme();
  const c = theme.custom;
  const [searchQuery, setSearchQuery] = useState("");
  const [bevent, setEvent] = useState({});
  const [insightOpen, setInsightOpen] = useState(false);
  const [insightRow, setInsightRow] = useState(null);
  const update_interval = 10000;

  // New state for GenAI response
  const [genaiLoading, setGenaiLoading] = useState(false);
  const [genaiError, setGenaiError] = useState(null);
  
  // Use context for GenAI state instead of local state
  const {
    genaiResponse,
    setGenaiResponse,
    genaiInterrupted,
    setgenaiInterrupted,
    genaiInterruptPrompt,
    setgenaiInterruptPrompt,
    genaiActionStrategy,
    setgenaiActionStrategy,
    genaiUpdatedConfig,
    setgenaiUpdatedConfig,
    genaiOriginalConfig,
    setgenaiOriginalConfig,
    genaiActionResponse,
    setgenaiActionResponse,
    rowIdToThreadId,
    setRowIdToThreadId,
  } = useContext(GenAIContext);

  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [editableConfig, setEditableConfig] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [showDiffView, setShowDiffView] = useState(false);
  const titleColor = c.textTitle;
  const panelBg = c.bgPanel;
  const tableBg = c.bgSurface;
  const rowBg = c.bgElevated;
  const rowAltBg = c.bgAlt;
  const rowHoverBg = c.rowHover;
  const borderColor = c.border;
  const gridTextColor = c.textPrimary;
  const mutedTextColor = c.textMuted;
  const inputBg = c.bgInput;
  const headerBg = c.headerGradient;

  useEffect(() => {
    const interval = setInterval(() => {
      fetchEvents(setEvent);
    }, update_interval);
    fetchEvents(setEvent);
    return () => clearInterval(interval);
  }, []);

  // GenAI API call for insight with caching and persistent state check
  useEffect(() => {
    if (insightOpen && insightRow) {

      // Check persistent state (localStorage) for this row
      // genaiResponse is a string, but we want to check if it matches this row
      // We'll assume that if genaiResponse is not empty and insightRow.id matches the last insightRow, it's valid
      // For more robust logic, you may want to store a mapping of rowId to response in persistent state
      // For now, if genaiResponse is not empty, use it
      let response = genaiResponse[rowIdToThreadId[insightRow.id]];
      if (response && typeof response === "string" && response.trim() !== "") {
        setGenaiLoading(false);
        setGenaiError(null);
        return;
      }

      // 3. Otherwise, fetch from API
      const fetchGenAI = async () => {
        setGenaiLoading(true);
        setGenaiError(null);
        setGenaiResponse(prev => ({ ...prev, [rowIdToThreadId[insightRow.id]]: "" }));
        try {
          const prompt = buildGenAIPrompt(insightRow);
          const { res, data } = await fetchSecurityAnalysis(prompt);
          const threadId = data.thread_id; // fallback if thread_id missing
          setRowIdToThreadId(prev => ({ ...prev, [insightRow.id]: threadId })); // update thread ID mapping
          if (!res.ok) throw new Error(data.error || "Chat error");
          setGenaiResponse(prev => ({ ...prev, [threadId]: data.output || "" }));
          setgenaiInterrupted(prev => ({ ...prev, [threadId]: data.interrupted || false }));
          setgenaiActionStrategy(prev => ({ ...prev, [threadId]: data.action_strategy || null }));
          setgenaiInterruptPrompt(prev => ({ ...prev, [threadId]: data.interrupt_prompt || null }));
          setgenaiUpdatedConfig(prev => ({ ...prev, [threadId]: data.updated_config || null }));
          setgenaiOriginalConfig(prev => ({ ...prev, [threadId]: data.original_config || null }));
        } catch (e) {
          setGenaiError(e.message || "Unknown error");
        } finally {
          setGenaiLoading(false);
        }
      };
      fetchGenAI();
    }
  }, [insightOpen, insightRow]);

  // load MobieXpert and MobiWatch event data
  const eventdata = Object.values(bevent).map((event) => ({
    id: event.id,
    cellID: event.cellID,
    ueID: event.ueID,
    source: event.source || "Unknown",
    name: event.name || "Unknown",
    time: parseTimestamp(event.timestamp) || "N/A",
    description: event.description || "No description available",
    severity: event.severity || "Medium",
    active: event.active || false,
  }));

  // Filter rows based on the search query
  const filteredRows = eventdata.filter((row) =>
    Object.values(row).some((value) =>
      value.toString().toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  // Handler for opening the insight dialog
  function handleInsightClick(row) {
    setInsightRow(row);
    setInsightOpen(true);
  }

  // Define columns INSIDE the component so it can access handleInsightClick
  const columns = [
    { field: "id", headerName: "ID", width: 70 },
    { field: "source", headerName: "Source", width: 120 },
    { field: "name", headerName: "Name", width: 150 },
    { field: "cellID", headerName: "Cell ID", width: 100 },
    { field: "ueID", headerName: "UE ID", width: 80 },
    { field: "time", headerName: "Time", width: 200 },
    {
      field: "severity",
      headerName: "Severity",
      width: 120,
      renderCell: (params) => {
        switch (params.value) {
          case "Critical":
            return (
              <>
                <Error color="error" /> {params.value}
              </>
            );
          case "Warning":
            return (
              <>
                <Warning color="warning" /> {params.value}
              </>
            );
          case "Info":
            return (
              <>
                <Info color="info" /> {params.value}
              </>
            );
          default:
            return params.value;
        }
      },
    },
    { field: "description", headerName: "Description", width: 500 },
    {
      field: "insight",
      headerName: "",
      width: 200,
      renderCell: (params) => (
        <Button
          variant="contained"
          size="small"
          sx={{
            backgroundColor: c.primaryMain,
            color: c.textOnPrimary,
            borderColor: c.borderStrong,
            '&:hover': {
              backgroundColor: c.primaryHover,
              borderColor: c.accentStrong,
            },
          }}
          onClick={() => handleInsightClick(params.row)}
        >
          <AutoAwesomeIcon sx={{ fontSize: 20, color: c.textOnPrimary, marginRight: 1 }} />
          MobiLLM Insight
        </Button>
      ),
    },
  ];

  return (
    <>
      <Grid container spacing={3} sx={{ padding: "10px" }}>
        <Grid size={12}>
          <PageHeader title="Issues" subtitle="Security Threats and Anomalies Detected" />
        </Grid>
        <Grid size={12}>
          <Card sx={{ ...recipes.panelSx(theme), backgroundColor: panelBg }}>
            <CardContent>
              <FormControl
                sx={{
                  width: { xs: "100%", md: "25ch" },
                  mb: 2,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    bgcolor: inputBg,
                    color: gridTextColor,
                    '& fieldset': {
                      borderColor,
                    },
                    '&:hover fieldset': {
                      borderColor: c.inputBorderHover,
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: c.accentStrong,
                      borderWidth: 2,
                    },
                  },
                  '& input::placeholder': {
                    color: mutedTextColor,
                    opacity: 1,
                  },
                }}
                variant="outlined"
              >
                <OutlinedInput
                  size="small"
                  id="search"
                  placeholder="Search…"
                  sx={{
                    flexGrow: 1,
                    color: gridTextColor,
                    fontWeight: 500,
                    '& input': { color: gridTextColor },
                  }}
                  startAdornment={
                    <InputAdornment position="start" sx={{ color: c.accent }}>
                      <SearchRoundedIcon fontSize="small" />
                    </InputAdornment>
                  }
                  inputProps={{
                    "aria-label": "search",
                  }}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </FormControl>

              <div
                style={{
                  height: 600,
                  width: "100%",
                  marginTop: "16px",
                  background: tableBg,
                  borderRadius: 8,
                  border: `1px solid ${borderColor}`,
                  boxShadow: c.shadowRaised,
                }}
              >
                <DataGrid
                  rows={filteredRows}
                  columns={columns}
                  // checkboxSelection
                  getRowClassName={(params) => {
                    const baseClass = params.indexRelativeToCurrentPage % 2 === 0 ? "even" : "odd";
                    const isInactive = !params.row.active;
                    return isInactive ? `${baseClass} inactive` : baseClass;
                  }}
                  initialState={{
                    pagination: { paginationModel: { pageSize: 5 } },
                  }}
                  pageSizeOptions={[5, 10, 25]}
                  disableColumnResize
                  density="compact"
                  sx={{
                    bgcolor: tableBg,
                    border: "none",
                    color: gridTextColor,
                    fontSize: 15,
                    // Data Grid v7+ paints each header cell; keep them transparent so the
                    // columnHeaders background below shows through.
                    '& .MuiDataGrid-columnHeader, & .MuiDataGrid-filler, & .MuiDataGrid-scrollbarFiller': {
                      backgroundColor: 'transparent',
                    },
                    '& .MuiDataGrid-columnHeaders': {
                      background: headerBg,
                      color: c.textOnPrimary,
                      fontWeight: 'bold',
                      fontSize: 16,
                      borderTopLeftRadius: 8,
                      borderTopRightRadius: 8,
                      borderColor: borderColor
                    },
                    '& .MuiDataGrid-columnHeader': {
                      outline: 'none',
                    },
                    '& .MuiDataGrid-columnSeparator': {
                      color: c.gridColumnSeparator,
                    },
                    '& .MuiDataGrid-row': {
                      bgcolor: rowBg,
                      color: gridTextColor,
                      '&.even': { bgcolor: rowAltBg },
                      '&:hover': { bgcolor: rowHoverBg },
                      '&.inactive': {
                        opacity: 0.45,
                        bgcolor: `${c.rowInactiveBg} !important`,
                        '&:hover': { bgcolor: `${c.rowInactiveHover} !important` },
                        '&.even': { bgcolor: `${c.rowInactiveAltBg} !important` },
                        '&.odd': { bgcolor: `${c.rowInactiveBg} !important` },
                      },
                    },
                    '& .MuiDataGrid-cell': {
                      borderBottom: `1px solid ${borderColor}`,
                      color: gridTextColor,
                    },
                    '& .MuiCheckbox-root': {
                      color: `${c.accentStrong} !important`,
                    },
                    '& .MuiDataGrid-footerContainer': {
                      background: tableBg,
                      borderTop: `1px solid ${borderColor}`,
                      color: gridTextColor,
                    },
                    '& .MuiTablePagination-root, & .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
                      color: gridTextColor,
                    },
                    '& .MuiTablePagination-selectIcon, & .MuiDataGrid-sortIcon, & .MuiDataGrid-menuIconButton': {
                      color: c.textSecondary,
                    },
                    '& .MuiIconButton-root.Mui-disabled': {
                      color: c.textPlaceholder,
                    },
                    '& .MuiDataGrid-overlay': {
                      backgroundColor: tableBg,
                      color: mutedTextColor,
                    },
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      {/* MobiLLM Insight Dialog */}
      <Slide direction="left" in={insightOpen} mountOnEnter unmountOnExit>
      <Paper
        elevation={8}
        sx={{
          position: "fixed",
          top: 80,
          right: 32,
          width: 800,
          maxWidth: "90vw",
          height: 600,
          // zIndex: 1400,
          display: "flex",
          flexDirection: "column",
          borderRadius: 4,
          ...recipes.overlaySx(theme),
          backdropFilter: "blur(8px)",
          resize: "both",           // <-- add this
          overflow: "auto",         // <-- and this
        }}
      >
        <Box
          sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: headerBg,
              color: 'primary.contrastText',
              px: 2,
              py: 1.2,
              borderBottom: `1px solid ${borderColor}`,
          }}
        >
          <SmartToyIcon sx={{ fontSize: 28, color: c.textOnPrimary }} />
          <Typography variant="subtitle1" fontWeight="bold" sx={{ color: c.textOnPrimary }}>
            MobiLLM Insight
          </Typography>
          <IconButton size="small" onClick={() => setInsightOpen(false)} sx={{ color: c.textOnPrimary, '&:hover': { backgroundColor: c.hoverOnPrimary } }}>
            <CloseIcon />
          </IconButton>
        </Box>
        <Box
          sx={{
            flex: 1,
            p: 2,
            overflowY: "auto",
            backgroundColor: c.bgSunken,
            color: gridTextColor,
          }}
        >
          {!insightRow && (
              <Typography sx={{ color: gridTextColor }}>No data selected.</Typography>
            )}
            {insightRow && genaiLoading && (
              <Typography sx={{ color: mutedTextColor }}>MobiLLM is analyzing the event...</Typography>
            )}
            {insightRow && genaiError && (
              <Typography color="error">Error: {genaiError}</Typography>
            )}
            {insightRow && !genaiLoading && !genaiError && (
              <Box
                sx={{
                  color: gridTextColor,
                  fontSize: 15,
                  lineHeight: 1.55,
                  '& p': { marginTop: 0 },
                  '& h1, & h2, & h3': { color: titleColor },
                  '& ul, & ol': { paddingLeft: 3 },
                  '& code': {
                    backgroundColor: c.bgCodeInline,
                    borderRadius: '4px',
                    color: c.textStrong,
                    padding: '1px 4px',
                  },
                }}
              >
                <ReactMarkdown
                  components={{
                    strong: ({node, ...props}) => <Typography component="span" sx={{ fontWeight: 'bold', color: titleColor, display: 'inline' }} {...props} />
                  }}
                >
                  {genaiResponse[rowIdToThreadId[insightRow.id]]}
                </ReactMarkdown>
              </Box>
            )}
            {/* Show Approve/Deny/Edit buttons if interrupted is true */}
            {insightRow && genaiInterrupted[rowIdToThreadId[insightRow.id]] === true && (
              <>
                <Button
                  sx={{
                    ml: 2,
                    backgroundColor: c.primaryMain,
                    color: c.textOnPrimary,
                    minWidth: 0,
                    px: 2,
                    borderRadius: 2,
                    boxShadow: 1,
                    '&:hover': {
                      backgroundColor: c.primaryHover,
                    },
                  }}
                  variant="contained"
                  onClick={() => {
                    setEditableConfig(
                      typeof genaiUpdatedConfig[rowIdToThreadId[insightRow.id]] === "object"
                        ? JSON.stringify(genaiUpdatedConfig[rowIdToThreadId[insightRow.id]], null, 2)
                        : (genaiUpdatedConfig[rowIdToThreadId[insightRow.id]] || "")
                    );
                    setReviewDialogOpen(true);
                  }}
                >
                  Review Actions
                </Button>
              </>
            )}
        </Box>
        <Box sx={{ p: 1, borderTop: `1px solid ${borderColor}`, textAlign: "right", backgroundColor: c.bgSubtle }}>
          <Button
            onClick={() => {
              // Clear GenAI state for this row/thread
              if (insightRow) {
                const threadId = rowIdToThreadId[insightRow.id];
                setGenaiResponse(prev => ({ ...prev, [threadId]: "" }));
                setGenaiError(null);
                setGenaiLoading(true);
                setgenaiInterrupted(prev => ({ ...prev, [threadId]: undefined }));
                setgenaiActionStrategy(prev => ({ ...prev, [threadId]: undefined }));
                setgenaiInterruptPrompt(prev => ({ ...prev, [threadId]: undefined }));
                setgenaiUpdatedConfig(prev => ({ ...prev, [threadId]: undefined }));
                setgenaiOriginalConfig(prev => ({ ...prev, [threadId]: undefined }));
                setgenaiActionResponse(prev => ({ ...prev, [threadId]: undefined }));
                // Trigger reload by setting insightRow to itself (forces useEffect to rerun)
                setInsightRow({ ...insightRow });
              }
            }}
            sx={{
              ...recipes.outlinedButtonSx(theme),
              minWidth: 0,
              px: 2,
              borderRadius: 2,
              boxShadow: c.shadowControl,
              mr: 1,
            }}
            variant="outlined"
          >
            Regenerate
          </Button>
          <Button 
            onClick={() => setInsightOpen(false)} 
            sx={{
              backgroundColor: c.primaryMain,
              color: c.textOnPrimary,
              minWidth: 0,
              px: 2,
              borderRadius: 2,
              boxShadow: 1,
              '&:hover': {
                backgroundColor: c.primaryHover,
              },
            }}
            variant="outlined">
            Close
          </Button>
        </Box>
      </Paper>
    </Slide>

    {/* Review Actions Dialog */}
    <Dialog
      open={reviewDialogOpen}
      onClose={() => setReviewDialogOpen(false)}
      maxWidth={false}
      PaperProps={{
        sx: {
          width: '75vw',
          maxWidth: '75vw',
          zIndex: 2000,
          borderRadius: 4,
          ...recipes.overlaySx(theme),
          backdropFilter: "blur(8px)",
        }
      }}
    >
      <DialogTitle
        sx={{
          alignItems: "center",
          borderBottom: `1px solid ${borderColor}`,
          color: titleColor,
          display: "flex",
          fontSize: 24,
          fontWeight: 750,
        }}
      >
        <AutoAwesomeIcon sx={{ color: c.accentStrong, fontSize: 32, mr: 1 }} />
        RAN Configuration Update Review
      </DialogTitle>
      {/* Show prompt only if not loading and no response yet */}
      {!actionLoading && insightRow && !genaiActionResponse[rowIdToThreadId[insightRow.id]] && (
        <Typography sx={{ px: 3, pt: 1, pb: 1, color: mutedTextColor }}>
          {genaiInterruptPrompt[rowIdToThreadId[insightRow.id]] || "Please review and edit the proposed RAN configuration below. Approve to apply, or deny to reject the changes."}
        </Typography>
      )}
      <DialogContent sx={{ backgroundColor: c.bgSunken, color: gridTextColor }}>
        {/* Loading spinner */}
        {actionLoading && (
          <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 120 }}>
            <Typography sx={{ color: mutedTextColor, mr: 2 }}>Executing actions...You may exit this dialog now and check the results later.</Typography>
            <CircularProgress size={32} sx={{ color: c.accentStrong }} />
          </Box>
        )}
        {/* Show response output if available */}
        {!actionLoading && insightRow && genaiActionResponse[rowIdToThreadId[insightRow.id]] && (
          <Box sx={{ px: 2, py: 2 }}>
            <Typography variant="h5" sx={{ color: titleColor, fontWeight: "bold", mb: 2, display: "flex", alignItems: "center" }}>
              {/* Choose icon based on response content */}
              {genaiActionResponse[rowIdToThreadId[insightRow.id]].toLowerCase().includes("error") ? (
                <ErrorIcon color="error" sx={{ mr: 1, fontSize: 32 }} />
              ) : genaiActionResponse[rowIdToThreadId[insightRow.id]].toLowerCase().includes("success") ||
                genaiActionResponse[rowIdToThreadId[insightRow.id]].toLowerCase().includes("approve") ? (
                <CheckCircleIcon color="success" sx={{ mr: 1, fontSize: 32 }} />
              ) : (
                <InfoIcon color="primary" sx={{ mr: 1, fontSize: 32 }} />
              )}
              Action Outcome
            </Typography>
            <Typography sx={{ whiteSpace: "pre-line", color: gridTextColor, fontSize: 18 }}>
              {genaiActionResponse[rowIdToThreadId[insightRow.id]]}
            </Typography>
          </Box>
        )}
        {/* Show config editor only if not loading and no response yet */}
        {!actionLoading && insightRow && !genaiActionResponse[rowIdToThreadId[insightRow.id]] && (
          <>
            <Button
              variant="outlined"
              sx={{
                backgroundColor: c.primaryMain,
                color: c.textOnPrimary,
                minWidth: 0,
                px: 2,
                borderRadius: 2,
                boxShadow: 1,
                '&:hover': {
                  backgroundColor: c.primaryHover,
                },
              }}
              onClick={() => setShowDiffView(prev => !prev)}
            >
              {showDiffView ? "Switch to Edit View" : "Show Diff"}
            </Button>
            {showDiffView ? (
              <Box sx={{
                border: `1px solid ${borderColor}`,
                borderRadius: 2,
                background: c.bgInset,
                p: 2,
                mb: 2,
                boxShadow: c.shadowBubble,
              }}>
                <Box sx={{ display: 'flex', gap: 2, mb: 1 }}>
                  <Typography variant="subtitle2" sx={{ color: c.accent, flex: 1, fontWeight: 600 }}>
                    Original Config
                  </Typography>
                  <Typography variant="subtitle2" sx={{ color: c.accent, flex: 1, fontWeight: 600 }}>
                    Updated Config
                  </Typography>
                </Box>
                <DiffViewer
                  oldValue={typeof genaiOriginalConfig[rowIdToThreadId[insightRow.id]] === "object"
                    ? JSON.stringify(genaiOriginalConfig[rowIdToThreadId[insightRow.id]], null, 2)
                    : (genaiOriginalConfig[rowIdToThreadId[insightRow.id]] || "")}
                  newValue={typeof genaiUpdatedConfig[rowIdToThreadId[insightRow.id]] === "object"
                    ? JSON.stringify(genaiUpdatedConfig[rowIdToThreadId[insightRow.id]], null, 2)
                    : (genaiUpdatedConfig[rowIdToThreadId[insightRow.id]] || "")}
                  splitView={true}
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
                onChange={e => setEditableConfig(e.target.value)}
                variant="outlined"
                sx={{
                  mt: 2,
                  fontFamily: "monospace",
                  '& .MuiInputLabel-root': {
                    color: mutedTextColor,
                  },
                  '& .MuiInputLabel-root.Mui-focused': {
                    color: c.accentStrong,
                  },
                  '& .MuiOutlinedInput-root': {
                    backgroundColor: inputBg,
                    color: gridTextColor,
                    '& fieldset': {
                      borderColor,
                    },
                    '&:hover fieldset': {
                      borderColor: c.inputBorderHover,
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: c.accentStrong,
                    },
                  },
                }}
                InputProps={{
                  style: { fontFamily: "monospace", color: gridTextColor }
                }}
              />
            )}
          </>
        )}
      </DialogContent>
      {/* Hide actions if loading or response is shown */}
      {!actionLoading && insightRow && !genaiActionResponse[rowIdToThreadId[insightRow.id]] && (
        <DialogActions sx={{ backgroundColor: c.bgSubtle, borderTop: `1px solid ${borderColor}`, px: 3, py: 2 }}>
          <Button
            color="error"
            variant="contained"
            sx={{
              backgroundColor: c.dangerBtn,
              color: c.textOnPrimary,
              minWidth: 0,
              px: 2,
              borderRadius: 2,
              boxShadow: 1,
              '&:hover': {
                backgroundColor: c.dangerBtnHover,
              },
            }}
            onClick={async () => {
              setActionLoading(true);
              const threadId = rowIdToThreadId[insightRow.id];
              try {
                const resp = await sendLLMResumeCommand({"type": "deny", "thread_id": threadId});
                setgenaiActionResponse(prev => ({ ...prev, [threadId]: resp.outcome}));
                // console.log(resp.outcome);
              } catch (e) {
                console.error("Deny action failed:", e);
              } finally {
                setActionLoading(false);
                // setgenaiInterrupted(prev => ({ ...prev, [threadId]: false }));
                setReviewDialogOpen(true);
              }
            }}
          >
            Deny
          </Button>
          <Button
            color="primary"
            variant="contained"
            sx={{
              backgroundColor: c.primaryMain,
              color: c.textOnPrimary,
              minWidth: 0,
              px: 2,
              borderRadius: 2,
              boxShadow: 1,
              '&:hover': {
                backgroundColor: c.primaryHover,
              },
            }}
            onClick={async () => {
              setActionLoading(true);
              const threadId = rowIdToThreadId[insightRow.id];
              try {
                const resp = await sendLLMResumeCommand({"type": "edit", "config_data": editableConfig, "thread_id": threadId});
                if (resp.interrupted == true) {
                  // the LLM further ask for reboot, deny the action
                  // console.log(resp.interrupt_prompt);
                  const final_resp = await sendLLMResumeCommand({"type": "deny", "thread_id": threadId});
                  setgenaiActionResponse(prev => ({ ...prev, [threadId]: final_resp.outcome}));
                  // console.log(final_resp.outcome);
                }
                else {
                  // the LLM don't ask for reboot, probably something wrong happened
                  console.log("MobiLLM asks for config update but did not ask for reboot, please debug response below.");
                  console.log(resp.outcome);
                  setgenaiActionResponse(prev => ({ ...prev, [threadId]: resp.outcome}));
                }
              } catch (e) {
                console.error("Approve action failed:", e);
                // setgenaiActionResponse("Error: " + e.message);
              } finally {
                setActionLoading(false);
                // setgenaiInterrupted(prev => ({ ...prev, [threadId]: false }));
                setReviewDialogOpen(true);
              }
            }}
          >
            Approve (No Reboot)
          </Button>
          <Button
            color="primary"
            variant="contained"
            sx={{
              backgroundColor: c.confirmBtn,
              color: c.textOnPrimary,
              minWidth: 0,
              px: 2,
              borderRadius: 2,
              boxShadow: 1,
              '&:hover': {
                backgroundColor: c.confirmBtnHover,
              },
            }}
            onClick={async () => {
              setActionLoading(true);
              const threadId = rowIdToThreadId[insightRow.id];
              try {
                const resp = await sendLLMResumeCommand({"type": "edit", "config_data": editableConfig, "thread_id": threadId});
                if (resp.interrupted == true) {
                  // the LLM further ask for reboot, accept the action
                  // console.log(resp.interrupt_prompt);
                  const final_resp = await sendLLMResumeCommand({"type": "accept", "thread_id": threadId});
                  setgenaiActionResponse(prev => ({ ...prev, [threadId]: final_resp.outcome}));
                  // console.log(final_resp.outcome);
                }
                else {
                  // the LLM don't ask for reboot, probably something wrong happened
                  console.log("MobiLLM asks for config update but did not ask for reboot, please debug response below.");
                  console.log(resp.outcome);
                  setgenaiActionResponse(prev => ({ ...prev, [threadId]: resp.outcome}));
                }
              } catch (e) {
                console.error("Approve action failed:", e);
                // setgenaiActionResponse("Error: " + e.message);
              } finally {
                setActionLoading(false);
                // setgenaiInterrupted(prev => ({ ...prev, [threadId]: false }));
                setReviewDialogOpen(true);
              }
            }}
          >
            Approve and Reboot RAN
          </Button>
        </DialogActions>
      )}
    </Dialog>
    </>
  );
}

export default IssuesPage;

import { useCallback, useMemo, useState } from "react";
import { Alert, Card, CardContent, Grid, useTheme } from "@mui/material";

import { useEvents } from "../../api";
import PageHeader from "../../components/PageHeader";
import * as recipes from "../../theme/recipes";
import { EventsTable } from "./components/EventsTable";
import { InsightPanel } from "./components/InsightPanel";
import { ReviewDialog } from "./components/ReviewDialog";
import { toEventRows, type EventRow } from "./eventRows";

/** Security threats and anomalies detected by MobieXpert / MobiWatch. */
export default function IssuesPage() {
  const theme = useTheme();
  const events = useEvents();
  const rows = useMemo(() => toEventRows(events.data), [events.data]);

  const [selected, setSelected] = useState<EventRow | null>(null);
  const [insightOpen, setInsightOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const openInsight = useCallback((row: EventRow) => {
    setSelected(row);
    setInsightOpen(true);
  }, []);

  return (
    <>
      <Grid container spacing={3} sx={{ padding: "10px" }}>
        <Grid size={12}>
          <PageHeader title="Issues" subtitle="Security Threats and Anomalies Detected" />
        </Grid>
        <Grid size={12}>
          <Card sx={recipes.panelSx(theme)}>
            <CardContent>
              {events.isError && !events.data && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  Could not load events: {events.error.message}
                </Alert>
              )}
              <EventsTable rows={rows} loading={events.isPending} onInsight={openInsight} />
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <InsightPanel
        open={insightOpen}
        event={selected}
        onClose={() => setInsightOpen(false)}
        onReview={() => setReviewOpen(true)}
      />
      <ReviewDialog open={reviewOpen} event={selected} onClose={() => setReviewOpen(false)} />
    </>
  );
}

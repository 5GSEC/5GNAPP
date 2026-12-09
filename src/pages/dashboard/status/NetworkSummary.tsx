import { Box, Button, Card, CardContent, Typography, useTheme } from "@mui/material";
import { LineChart } from "@mui/x-charts/LineChart";
import AssessmentIcon from "@mui/icons-material/Assessment";
import CellTowerIcon from "@mui/icons-material/CellTower";
import RefreshIcon from "@mui/icons-material/Refresh";
import SmartphoneIcon from "@mui/icons-material/Smartphone";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import TrendingFlatIcon from "@mui/icons-material/TrendingFlat";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";

import type { TimeSeriesData } from "../../../api";
import * as recipes from "../../../theme/recipes";
import { computeTrend, METRICS, toPoints, valueRange, type Metric } from "./status";

const METRIC_ICONS: Record<Metric["key"], typeof CellTowerIcon> = {
  active_bs: CellTowerIcon,
  active_ue: SmartphoneIcon,
  critical_event: WarningAmberIcon,
  total_event: AssessmentIcon,
};

const TREND_ICONS = { up: TrendingUpIcon, down: TrendingDownIcon, flat: TrendingFlatIcon };

interface NetworkSummaryProps {
  timeSeries: TimeSeriesData | undefined;
  onRefresh: () => void;
  refreshing?: boolean;
}

/** Four headline metrics, each with a sparkline and its latest change. */
export function NetworkSummary({ timeSeries, onRefresh, refreshing = false }: NetworkSummaryProps) {
  const theme = useTheme();
  const c = theme.custom;

  return (
    <Card sx={{ width: "100%", height: "100%", mb: 0, ...recipes.panelSx(theme) }}>
      <CardContent>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Typography
            variant="h6"
            sx={{
              color: c.textTitle,
              fontSize: "1.25rem",
              fontWeight: "bold",
              mb: 2,
              display: "flex",
              alignItems: "center",
            }}
          >
            <CellTowerIcon sx={{ fontSize: 28, color: c.accent, mr: 1.5 }} />
            Network Summary
          </Typography>
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={onRefresh}
            disabled={refreshing}
            sx={{ ...recipes.outlinedButtonSx(theme), fontWeight: "bold" }}
          >
            Refresh
          </Button>
        </Box>

        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
          {METRICS.map((metric) => (
            <MetricCard key={metric.key} metric={metric} series={timeSeries?.[metric.key]} />
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}

function MetricCard({
  metric,
  series,
}: {
  metric: Metric;
  series: TimeSeriesData[Metric["key"]] | undefined;
}) {
  const c = useTheme().custom;
  const points = toPoints(series);
  const timestamps = points.map((p) => p.ts);
  const values = points.map((p) => p.val);
  const latest = values.at(-1) ?? 0;
  const trend = computeTrend(values);
  const range = valueRange(values);

  // Only event counts are colored: rising is bad, falling or flat is good.
  const trendColor = !metric.risingIsBad
    ? c.chartNeutral
    : trend.direction === "up"
      ? c.chartCritical
      : c.chartOk;
  const Icon = METRIC_ICONS[metric.key];
  const TrendIcon = TREND_ICONS[trend.direction];

  return (
    <Card
      variant="outlined"
      sx={{
        flex: "1 1 0",
        minWidth: 0,
        minHeight: 180,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: c.bgTable,
        borderColor: c.border,
        color: c.textPrimary,
      }}
    >
      <CardContent sx={{ pb: "8px !important" }}>
        <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
          <Icon
            fontSize="small"
            sx={{ mr: 1, color: metric.key === "critical_event" ? c.chartCritical : c.accent }}
          />
          <Typography variant="subtitle2" sx={{ color: c.textPrimary, fontWeight: 600 }}>
            {metric.label}
          </Typography>
        </Box>
        <Typography variant="h6" sx={{ color: c.textTitle, fontWeight: "bold" }}>
          {latest}
        </Typography>

        {points.length === 0 ? (
          <Typography variant="body2" sx={{ color: c.textMuted }}>
            No data
          </Typography>
        ) : (
          <>
            <LineChart
              xAxis={[
                {
                  scaleType: "time",
                  data: timestamps,
                  valueFormatter: (ts: number) =>
                    new Date(ts * 1000).toLocaleTimeString("en-US", { hour12: false }),
                  min: Math.min(...timestamps),
                  max: Math.max(...timestamps),
                  position: "none",
                },
              ]}
              yAxis={[{ ...range, position: "none" }]}
              series={[{ data: values, showMark: false, color: trendColor, area: true }]}
              sx={{
                // trendColor is a hex token; "22" adds ~13% opacity.
                "& .MuiAreaElement-root": { fill: `${trendColor}22` },
                "& .MuiChartsAxis-root text": { fill: c.chartAxis },
              }}
              height={90}
              margin={{ top: 5, bottom: 5, left: 2, right: 0 }}
              grid={{ horizontal: false, vertical: false }}
            />
            <Box
              sx={{
                mt: 0.5,
                px: 1.5,
                borderRadius: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: c.bgMetricChip,
                border: c.panelBorder,
                boxShadow: c.shadowInset,
                minHeight: 30,
              }}
            >
              <TrendIcon sx={{ color: trendColor, fontSize: 18, mr: 0.5 }} />
              <Typography
                variant="body2"
                sx={{ color: trendColor, fontWeight: 600, fontSize: "1rem", mr: 0.5 }}
              >
                {trend.percent}%
              </Typography>
            </Box>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------------------------------------------------------------------- */
/*  forecastApi.js                                                         */
/*  GET /DS/dashboard/forecast-data — endpoint path + the pure logic that  */
/*  merges "previous" (trend-data) and "future" (forecast-data) totals     */
/*  into one date-ordered row list a line chart can render.                */
/*                                                                         */
/*  Both endpoints share the same response shape, so the forecast response */
/*  is mapped with trendApi.mapTrendDataToSections — nothing new to parse. */
/*  Only each date's TOTAL value is used (row.total, see trendApi.js).     */
/* ---------------------------------------------------------------------- */

import { formatDateLabel, parseTrendDate } from "./Utils";

export const FORECAST_DATA_ENDPOINT = "/DS/dashboard/forecast-data";

/** dataKey used for a series' forecast line, e.g. "Loans (Forecast)". */
export function forecastKeyFor(name) {
  return `${name} (Forecast)`;
}

/** A row's total: the API's `totalvalue` when present (row.total), otherwise
 * the sum of its product values. */
function totalOf(row) {
  if (Number.isFinite(row?.total)) return row.total;
  return (Array.isArray(row?.values) ? row.values : []).reduce(
    (sum, v) => sum + (Number(v) || 0),
    0,
  );
}

/** Section rows -> [{ iso, time, total }], oldest first. Rows with an
 * unparseable date are skipped rather than crashing the chart. */
function toPoints(section) {
  if (!Array.isArray(section?.data)) return [];
  return section.data
    .map((row) => {
      const date = parseTrendDate(row?.date);
      if (!date) return null;
      return { iso: row.date, time: date.getTime(), total: totalOf(row) };
    })
    .filter(Boolean)
    .sort((a, b) => a.time - b.time);
}

/**
 * @param series  { name, trendSection, forecastSection }[]
 *   - name: label used as the chart dataKey (e.g. "Demand Deposits")
 *   - trendSection: section from trend-data    (previous days)
 *   - forecastSection: section from forecast-data (future days)
 *
 * @returns {
 *   rows: Array<{ date, __time, __isForecast, [name]?, [`${name} (Forecast)`]? }>,
 *   firstForecastLabel: string | null,  // x value where the forecast zone starts
 *   lastLabel: string | null,
 *   hasActual: boolean,
 *   hasForecast: boolean,
 * }
 *
 * Rules:
 *  - Actual values live under `name`, forecast values under `name (Forecast)`,
 *    so the chart can style them differently (solid vs dashed).
 *  - A forecast date on/before the series' last actual date is dropped —
 *    real data always wins over a prediction for the same day.
 *  - The last actual point is repeated on the forecast key, so the dashed
 *    line starts exactly where the solid line ends (no visual gap).
 */
export function buildForecastChartData(series) {
  const rowsByTime = new Map();
  let lastActualTime = null;
  let hasActual = false;
  let hasForecast = false;

  const rowAt = (time, iso) => {
    if (!rowsByTime.has(time)) {
      rowsByTime.set(time, { date: formatDateLabel(iso), __time: time });
    }
    return rowsByTime.get(time);
  };

  series.forEach(({ name, trendSection, forecastSection }) => {
    const actual = toPoints(trendSection);
    const lastActual = actual.length ? actual[actual.length - 1] : null;

    actual.forEach((p) => {
      rowAt(p.time, p.iso)[name] = p.total;
    });
    if (lastActual) {
      hasActual = true;
      lastActualTime = Math.max(lastActualTime ?? -Infinity, lastActual.time);
    }

    const future = toPoints(forecastSection).filter(
      (p) => !lastActual || p.time > lastActual.time,
    );
    if (!future.length) return;

    hasForecast = true;
    const forecastKey = forecastKeyFor(name);
    if (lastActual) {
      rowAt(lastActual.time, lastActual.iso)[forecastKey] = lastActual.total;
    }
    future.forEach((p) => {
      rowAt(p.time, p.iso)[forecastKey] = p.total;
    });
  });

  const rows = [...rowsByTime.values()]
    .sort((a, b) => a.__time - b.__time)
    .map((row) => ({
      ...row,
      __isForecast: lastActualTime == null || row.__time > lastActualTime,
    }));

  const firstForecastRow = rows.find((r) => r.__isForecast);

  return {
    rows,
    firstForecastLabel: hasForecast ? (firstForecastRow?.date ?? null) : null,
    lastLabel: rows.length ? rows[rows.length - 1].date : null,
    hasActual,
    hasForecast,
  };
}















/* ---------------------------------------------------------------------- */
/*  ForecastChartPanel.jsx                                                 */
/*  REUSABLE: one panel for every "previous days + forecast" line chart.   */
/*  Used for Deposits (Demand + Time Deposits lines) and Loans (one line)  */
/*  — only the `series` prop differs.                                      */
/*                                                                         */
/*  Previous days (trend-data) are drawn as solid lines, future days       */
/*  (forecast-data) as dashed lines of the same color, with the forecast   */
/*  zone lightly shaded. Only the date-wise TOTAL value is plotted.        */
/*  View only — no click handlers on the chart itself.                     */
/* ---------------------------------------------------------------------- */

import React, { useMemo } from "react";
import { Box, Stack, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { glass } from "../../theme/themePrimitives"; // adjust path to match your project structure
import { GlassPanel, PanelHeader, RADIUS, textSecondarySx } from "./Common";
import { formatAmount } from "./Utils";
import { buildForecastChartData, forecastKeyFor } from "./forecastApi";

// Compact Y-axis ticks (e.g. "26.6L", "2.7Cr") — formatAmount is too wide for an axis.
const compactNumber = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Y-axis range with headroom, so small day-to-day movement stays visible
 * instead of being flattened against a zero baseline. */
function computeYDomain(rows, keys) {
  const values = [];
  rows.forEach((row) =>
    keys.forEach((key) => {
      if (Number.isFinite(row[key])) values.push(row[key]);
    }),
  );
  if (!values.length) return ["auto", "auto"];

  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = (max - min) * 0.15 || Math.abs(max) * 0.05 || 1;
  const lower = min >= 0 ? Math.max(0, min - pad) : min - pad;
  return [lower, max + pad];
}

function ForecastTooltip({ active, payload, label, series, theme }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  // Read straight off the row: actual days show the solid series, forecast
  // days the forecast series — the connector point that joins the two lines
  // is therefore never shown twice.
  const entries = series
    .map((s) => {
      const key = row.__isForecast ? forecastKeyFor(s.name) : s.name;
      return { ...s, value: row[key] };
    })
    .filter((s) => Number.isFinite(s.value));
  if (!entries.length) return null;

  return (
    <Box
      sx={{
        background: glass.panel(0.92),
        backdropFilter: "blur(16px) saturate(160%)",
        border: `1px solid ${glass.border}`,
        borderRadius: RADIUS.sm,
        px: 1.5,
        py: 1,
        boxShadow: theme.shadows[8],
      }}
    >
      <Typography
        sx={{
          fontSize: 11.5,
          fontWeight: 600,
          color: "text.secondary",
          mb: 0.5,
        }}
      >
        {label}
        {row.__isForecast ? " · Forecast" : ""}
      </Typography>
      {entries.map((s) => (
        <Stack
          key={s.name}
          direction="row"
          spacing={0.75}
          alignItems="center"
          sx={{ mb: 0.25 }}
        >
          <Box
            sx={{
              width: 7,
              height: 7,
              borderRadius: "2px",
              bgcolor: s.color,
              flexShrink: 0,
            }}
          />
          <Typography sx={{ fontSize: 11.5, color: "text.primary" }}>
            {s.name}: <b>{formatAmount(s.value)}</b>
          </Typography>
        </Stack>
      ))}
    </Box>
  );
}

function LegendItem({ color, label, dashed = false }) {
  return (
    <Stack direction="row" spacing={0.75} alignItems="center">
      <Box
        sx={{
          width: 14,
          height: 0,
          borderTop: `2.5px ${dashed ? "dashed" : "solid"} ${color}`,
        }}
      />
      <Typography sx={{ ...textSecondarySx, fontSize: 11, fontWeight: 500 }}>
        {label}
      </Typography>
    </Stack>
  );
}

/**
 * Props:
 *  - title: panel heading (e.g. "Deposits Forecast").
 *  - subtitle: optional caption under the heading.
 *  - icon: MUI icon component for the panel header.
 *  - series: { name, color, trendSection, forecastSection }[]
 *      one line per entry; sections are the mapped trend-data / forecast-data
 *      sections (see trendApi.mapTrendDataToSections).
 *  - loading: optional boolean — forecast request still in flight.
 *  - panelId / selectedPanel / onSelectPanel: click-to-highlight wiring,
 *    shared with every other panel (see GlassPanel in Common.jsx).
 */
export default function ForecastChartPanel({
  title,
  subtitle,
  icon,
  series,
  loading = false,
  panelId,
  selectedPanel,
  onSelectPanel,
}) {
  const theme = useTheme();
  const gridStrokeColor = alpha(theme.palette.text.primary, 0.08);

  const { rows, firstForecastLabel, lastLabel, hasActual, hasForecast } =
    useMemo(() => buildForecastChartData(series), [series]);

  const lineKeys = useMemo(
    () => series.flatMap((s) => [s.name, forecastKeyFor(s.name)]),
    [series],
  );
  const yDomain = useMemo(
    () => computeYDomain(rows, lineKeys),
    [rows, lineKeys],
  );

  const hasData = rows.length > 0;

  return (
    <GlassPanel
      sx={{ p: 3 }}
      selected={selectedPanel === panelId}
      onClick={() => onSelectPanel?.(panelId)}
    >
      <PanelHeader icon={icon} title={title} />
      {subtitle && (
        <Typography
          sx={{ ...textSecondarySx, fontSize: 12.5, mt: -1.5, mb: 1.5 }}
        >
          {subtitle}
        </Typography>
      )}

      {hasData ? (
        <Box
          sx={{
            width: "100%",
            height: 240,
            "& svg:focus, & svg *:focus": { outline: "none" },
          }}
        >
          <ResponsiveContainer>
            <LineChart
              data={rows}
              margin={{ top: 20, right: 12, left: -4, bottom: 6 }}
            >
              <CartesianGrid
                vertical={false}
                stroke={gridStrokeColor}
                strokeDasharray="3 5"
              />
              {hasForecast && firstForecastLabel && (
                <ReferenceArea
                  x1={firstForecastLabel}
                  x2={lastLabel}
                  fill={theme.palette.text.primary}
                  fillOpacity={0.04}
                  stroke="none"
                  label={{
                    value: "Forecast",
                    position: "insideTopRight",
                    fontSize: 10,
                    fill: theme.palette.text.secondary,
                  }}
                />
              )}
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: theme.palette.text.secondary }}
                axisLine={{ stroke: gridStrokeColor }}
                tickLine={false}
                interval={0}
                height={30}
              />
              <YAxis
                domain={yDomain}
                tickFormatter={(v) => compactNumber.format(v)}
                tick={{ fontSize: 11, fill: theme.palette.text.secondary }}
                axisLine={false}
                tickLine={false}
                width={52}
              />
              <Tooltip
                content={(props) => (
                  <ForecastTooltip {...props} series={series} theme={theme} />
                )}
              />
              {series.map((s) => (
                <Line
                  key={s.name}
                  type="monotone"
                  dataKey={s.name}
                  stroke={s.color}
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: s.color, strokeWidth: 0 }}
                  activeDot={{ r: 4.5 }}
                  isAnimationActive={false}
                  connectNulls={false}
                />
              ))}
              {series.map((s) => (
                <Line
                  key={forecastKeyFor(s.name)}
                  type="monotone"
                  dataKey={forecastKeyFor(s.name)}
                  stroke={s.color}
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  dot={{ r: 3, fill: s.color, strokeWidth: 0 }}
                  activeDot={{ r: 4.5 }}
                  isAnimationActive={false}
                  connectNulls={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </Box>
      ) : (
        <Typography sx={{ ...textSecondarySx, fontSize: 12.5 }}>
          {loading ? "Loading forecast…" : "No data available."}
        </Typography>
      )}

      {hasData && (
        <Stack
          direction="row"
          spacing={2}
          flexWrap="wrap"
          rowGap={0.5}
          sx={{ mt: 1.5 }}
        >
          {series.map((s) => (
            <LegendItem key={s.name} color={s.color} label={s.name} />
          ))}
          {hasActual && hasForecast && (
            <LegendItem
              color={theme.palette.text.secondary}
              label="Forecast"
              dashed
            />
          )}
        </Stack>
      )}

      {hasData && !hasForecast && (
        <Typography sx={{ ...textSecondarySx, fontSize: 11.5, mt: 1 }}>
          {loading ? "Loading forecast…" : "Forecast data is not available."}
        </Typography>
      )}
    </GlassPanel>
  );
}



















// trendApi.js

function mapDataRows(rawData, expectedLength) {
  if (!Array.isArray(rawData)) return [];
  return rawData
    .filter(
      (row) => row && typeof row === "object" && typeof row.date === "string",
    )
    .map((row) => {
      const rawValues = Array.isArray(row.values) ? row.values : [];
      const values = Array.from({ length: expectedLength }, (_, i) =>
        toSafeAmount(rawValues[i]),
      );
      // API's date-wise total; falls back to the sum of values if missing/invalid.
      const apiTotal = Number(row.totalvalue);
      const total =
        row.totalvalue != null && Number.isFinite(apiTotal) && apiTotal >= 0
          ? apiTotal
          : values.reduce((sum, v) => sum + v, 0);
      return { date: row.date, values, total };
    })
    .sort((a, b) => {
      const da = parseTrendDate(a.date);
      const db = parseTrendDate(b.date);
      if (!da || !db) return 0;
      return da - db;
    });
}













// DashboardPage.jsx

import React, { useEffect, useMemo } from "react";
import { Box, Button, Typography } from "@mui/material";
import useApi from "../../hooks/useApi"; // adjust path to match your project structure
import DepositsLoansDashboard from "./DepositsLoansDashboard";
import Loading from "./Loading";
import mapApiToDashboardData from "./MapApiToDashboardData";
import { mapTrendDataToSections, TREND_DATA_ENDPOINT } from "./trendApi";
import { FORECAST_DATA_ENDPOINT } from "./forecastApi";
import { textSecondarySx } from "./Common";

const DASHBOARD_ENDPOINT = "/DS/dashboard/dashboard-data";

export default function DashboardPage() {
  const { data: apiResponse, error, loading, callApi } = useApi();
  const {
    data: trendResponse,
    error: trendError,
    loading: trendLoading,
    callApi: callTrendApi,
  } = useApi();
  const {
    data: forecastResponse,
    loading: forecastLoading,
    callApi: callForecastApi,
  } = useApi();

  useEffect(() => {
    // All three fetches fire in parallel — they feed independent parts of the page.
    callApi(DASHBOARD_ENDPOINT).catch(() => {});
    callTrendApi(TREND_DATA_ENDPOINT).catch(() => {});
    // Forecast is non-critical: if it fails, the forecast charts just show
    // the previous days (see ForecastChartPanel) — it never blocks the page.
    callForecastApi(FORECAST_DATA_ENDPOINT).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dashboardData = useMemo(() => {
    const section =
      apiResponse?.data?.staticDashboardData?.YSA ??
      apiResponse?.data?.staticDashboardData?.[0];
    return mapApiToDashboardData(section);
  }, [apiResponse]);

  const trendSections = useMemo(
    () => mapTrendDataToSections(trendResponse?.data),
    [trendResponse],
  );

  // forecast-data has the same response shape as trend-data.
  const forecastSections = useMemo(
    () => mapTrendDataToSections(forecastResponse?.data),
    [forecastResponse],
  );

  const isLoading = (loading || trendLoading) && !dashboardData;
  const hasError = error || trendError;

  if (isLoading) {
    return (
      <Loading
        label="Loading Dashboard…"
        labelSx={textSecondarySx}
        minHeight="calc(100vh - 64px)"
      />
    );
  }

  if (hasError) {
    const failedMessage =
      error?.response?.data?.message ||
      error?.message ||
      trendError?.response?.data?.message ||
      trendError?.message ||
      "Something went wrong while fetching data.";
    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "60vh",
          gap: 2,
          textAlign: "center",
          px: 3,
        }}
      >
        <Typography sx={{ fontWeight: 700 }}>
          Couldn't load the dashboard
        </Typography>
        <Typography sx={textSecondarySx}>{failedMessage}</Typography>
        <Button
          variant="contained"
          onClick={() => {
            callApi(DASHBOARD_ENDPOINT);
            callTrendApi(TREND_DATA_ENDPOINT);
            callForecastApi(FORECAST_DATA_ENDPOINT);
          }}
        >
          Retry
        </Button>
      </Box>
    );
  }

  if (!dashboardData) {
    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "60vh",
        }}
      >
        <Typography sx={textSecondarySx}>
          No dashboard data available.
        </Typography>
      </Box>
    );
  }

  return (
    <DepositsLoansDashboard
      data={dashboardData}
      trendSections={trendSections}
      forecastSections={forecastSections}
      forecastLoading={forecastLoading}
    />
  );
}












//DepositLoansDashboard

import ForecastChartPanel from "./ForecastChartPanel";







const DEMAND_COLOR = "#2a78d6";
const TIME_COLOR = "#6250d6";
const LOANS_COLOR = "#1f9d8b";







export default function DepositsLoansDashboard({
  data,
  trendSections,
  forecastSections,
  forecastLoading = false,
}) {








  const depositSeries = useMemo(
    () => [
      {
        name: "Demand Deposits",
        color: DEMAND_COLOR,
        trendSection: trendSection(trendSections, "demandDeposits"),
        forecastSection: trendSection(forecastSections, "demandDeposits"),
      },
      {
        name: "Time Deposits",
        color: TIME_COLOR,
        trendSection: trendSection(trendSections, "timeDeposits"),
        forecastSection: trendSection(forecastSections, "timeDeposits"),
      },
    ],
    [trendSections, forecastSections],
  );

  const loanSeries = useMemo(
    () => [
      {
        name: "Loans",
        color: LOANS_COLOR,
        trendSection: trendSection(trendSections, "loans", "loansBreakdown"),
        forecastSection: trendSection(forecastSections, "loans", "loansBreakdown"),
      },
    ],
    [trendSections, forecastSections],
  );














      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
          gap: 2.5,
        }}
      >
        <ForecastChartPanel
          icon={TrendingUpRoundedIcon}
          title="Deposits Forecast"
          subtitle="Previous days (solid) and forecast (dashed) — total value"
          series={depositSeries}
          loading={forecastLoading}
          panelId="deposits-forecast"
          selectedPanel={selectedPanel}
          onSelectPanel={setSelectedPanel}
        />
        <ForecastChartPanel
          icon={TrendingUpRoundedIcon}
          title="Loans Forecast"
          subtitle="Previous days (solid) and forecast (dashed) — total value"
          series={loanSeries}
          loading={forecastLoading}
          panelId="loans-forecast"
          selectedPanel={selectedPanel}
          onSelectPanel={setSelectedPanel}
        />
      </Box>







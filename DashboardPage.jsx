/* ---------------------------------------------------------------------- */
/*  kpiCards.js                                                            */
/*  Pure logic that turns the trend-data / forecast-data sections (and the */
/*  CASA gauge value) into the card configs DashboardOverview renders.     */
/*  Nothing here is static: every value, tag and chart series is derived   */
/*  from the API data, so cards and tags change when the data changes.     */
/*                                                                         */
/*  Card order: Total Deposits, Demand, Time, Loans, CASA, Forecast.       */
/* ---------------------------------------------------------------------- */

import { formatDateLabel } from "./Utils";

const TOTAL_KEYS = ["totalDeposits", "totaldeposittrend"];
const DEMAND_KEYS = ["demandDeposits"];
const TIME_KEYS = ["timeDeposits"];
const LOAN_KEYS = ["loans", "loansBreakdown"];
const CASA_KEYS = ["casaRatioTrends"];

const amountFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 2,
});

const formatAmountCompact = (value) =>
  Number.isFinite(value) ? amountFormatter.format(value) : "—";

/** 41.43 -> "41.4%", 86 -> "86%" (no trailing ".0"). */
const formatPercent = (value) => `${Number(value.toFixed(1))}%`;

const latestOf = (series) => (series.length ? series[series.length - 1] : null);

function findSection(sections, keys) {
  for (const key of keys) {
    const found = sections?.find((s) => s.key === key);
    if (found) return found;
  }
  return undefined;
}

/** Day-wise totals, oldest -> latest (row.total is set by trendApi.js). */
function totalsOf(section) {
  return (section?.data ?? [])
    .map((row) => row.total)
    .filter((total) => Number.isFinite(total));
}

/** Total deposits per day: the API's totalDeposits section, or — if it is
 * missing — Demand + Time added day by day. */
function depositTotals(sections) {
  const total = totalsOf(findSection(sections, TOTAL_KEYS));
  if (total.length) return total;

  const demand = totalsOf(findSection(sections, DEMAND_KEYS));
  const time = totalsOf(findSection(sections, TIME_KEYS));
  const length = Math.min(demand.length, time.length);
  return Array.from({ length }, (_, i) => demand[i] + time[i]);
}

/** Latest date found in any section, as "18-Apr". Null if there is none. */
function latestDateLabel(sections) {
  const candidates = [TOTAL_KEYS, DEMAND_KEYS, TIME_KEYS, LOAN_KEYS];
  for (const keys of candidates) {
    const rows = findSection(sections, keys)?.data;
    const last = rows?.length ? rows[rows.length - 1] : null;
    if (last?.date) return formatDateLabel(last.date);
  }
  return null;
}

/** "41.4%" when both numbers are usable, else null (tag is then hidden). */
function shareTag(part, whole, suffix) {
  if (!Number.isFinite(part) || !Number.isFinite(whole) || whole <= 0) {
    return null;
  }
  return `${formatPercent((part / whole) * 100)} ${suffix}`;
}

/** Which CASA band the value falls in, e.g. "Below 30%". */
function casaBandTag(percent, bands) {
  if (!Number.isFinite(percent) || !bands) return null;
  const { low, high } = bands;
  if (!Number.isFinite(low) || !Number.isFinite(high)) return null;
  if (percent < low) return `Below ${low}%`;
  if (percent > high) return `Above ${high}%`;
  return `${low}% – ${high}%`;
}

/**
 * @param trendSections     sections from trend-data (previous days)
 * @param forecastSections  sections from forecast-data (future days)
 * @param casaPercent       CASA ratio as 0–100, or null (data.casaGauge.value)
 * @param casaBands         { low, high } or null (data.casaGauge.bands)
 * @returns card configs: { id, label, type, gradient, tag, value?,
 *          valueGroup?, series?, seriesList?, percent? }
 */
export function buildKpiCards({
  trendSections,
  forecastSections,
  casaPercent,
  casaBands,
}) {
  const depositSeries = depositTotals(trendSections);
  const demandSeries = totalsOf(findSection(trendSections, DEMAND_KEYS));
  const timeSeries = totalsOf(findSection(trendSections, TIME_KEYS));
  const loanSeries = totalsOf(findSection(trendSections, LOAN_KEYS));
  const casaSeries = totalsOf(findSection(trendSections, CASA_KEYS));

  const totalNow = latestOf(depositSeries);
  const demandNow = latestOf(demandSeries);
  const timeNow = latestOf(timeSeries);
  const loansNow = latestOf(loanSeries);

  const casaValue = Number.isFinite(casaPercent)
    ? casaPercent
    : latestOf(casaSeries);

  const asOn = latestDateLabel(trendSections);

  const depositForecast = depositTotals(forecastSections);
  const loanForecast = totalsOf(findSection(forecastSections, LOAN_KEYS));
  const forecastEnd = latestDateLabel(forecastSections);

  return [
    {
      id: "total-deposits",
      label: "Total Deposits",
      type: "area",
      gradient: ["#e5489b", "#b3206c"],
      value: formatAmountCompact(totalNow),
      series: depositSeries,
      tag: asOn ? `As on ${asOn}` : null,
    },
    {
      id: "demand-deposits",
      label: "Demand Deposits",
      type: "bar",
      gradient: ["#7b4dea", "#5a2fd6"],
      value: formatAmountCompact(demandNow),
      series: demandSeries,
      tag: shareTag(demandNow, totalNow, "of total"),
    },
    {
      id: "time-deposits",
      label: "Time Deposits",
      type: "line",
      gradient: ["#3b82f6", "#1d4ed8"],
      value: formatAmountCompact(timeNow),
      series: timeSeries,
      tag: shareTag(timeNow, totalNow, "of total"),
    },
    {
      id: "loans",
      label: "Loans",
      type: "step",
      gradient: ["#1fb68c", "#0b7a63"],
      value: formatAmountCompact(loansNow),
      series: loanSeries,
      tag: shareTag(loansNow, totalNow, "of deposits"),
    },
    {
      id: "casa-ratio",
      label: "CASA Ratio",
      type: "progress",
      gradient: ["#ff9a3d", "#f26b0c"],
      value: Number.isFinite(casaValue) ? formatPercent(casaValue) : "—",
      percent: casaValue,
      tag: casaBandTag(casaValue, casaBands),
    },
    {
      id: "forecast",
      label: "Forecast",
      type: "forecast",
      gradient: ["#22b8cf", "#0e7490"],
      // Value on the last forecast day.
      valueGroup: [
        {
          caption: "Deposits",
          value: formatAmountCompact(latestOf(depositForecast)),
        },
        {
          caption: "Loans",
          value: formatAmountCompact(latestOf(loanForecast)),
        },
      ],
      seriesList: [depositForecast, loanForecast],
      tag: forecastEnd ? `By ${forecastEnd}` : null,
    },
  ];
}











/* ---------------------------------------------------------------------- */
/*  KpiStatCard.jsx                                                        */
/*  Small gradient stat box: label, value + tag row, mini chart.*/
/*  Presentational only — no data fetching, no click behaviour.            */
/*                                                                         */
/*  `type` picks the mini chart so the boxes look different:               */
/*    "area"     filled trend line                                         */
/*    "bar"      day-wise bars (latest day emphasised)                     */
/*    "line"     plain trend line                                          */
/*    "step"     stepped area                                              */
/*    "progress" single stacked bar showing `percent` out of 100           */
/*    "forecast" two dashed lines (see `seriesList`)                       */
/*                                                                         */
/*  Charts are "zoomed": the Y range hugs the data (with headroom) instead */
/*  of starting at 0, so small day-to-day changes stay visible. Identical  */
/*  values on every day still draw a flat chart — that is the real data.   */
/* ---------------------------------------------------------------------- */

import React, { useMemo } from "react";
import { Box, Stack, Typography } from "@mui/material";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { RADIUS } from "./Common";

const CHART_HEIGHT = 64;
const CHART_MARGIN = { top: 4, right: 0, left: 0, bottom: 0 };
const WHITE = "#ffffff";
const WHITE_SOFT = "rgba(255,255,255,0.55)";
const WHITE_FILL = "rgba(255,255,255,0.28)";


/* ---- load animation -------------------------------------------------------
 * The mini charts draw in gradually when they first appear. Scoped to this
 * file on purpose: only the overview's KPI charts animate; no other panel does.
 * Users who prefer reduced motion get the charts instantly instead. */
const ANIMATION_MS = 2000;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const chartAnimation = () => ({
  isAnimationActive: !prefersReducedMotion(),
  animationDuration: ANIMATION_MS,
  animationEasing: "ease-out",
});


/**
 * Y range hugging the data. `below` / `above` are multiples of the data
 * range added under the minimum / over the maximum. When every value is the
 * same (range 0) a 5% band of the value is used so the chart stays centred.
 */
function zoomDomain(values, below, above) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const unit = max - min || Math.abs(max) * 0.05 || 1;
  return [min - unit * below, max + unit * above];
}

function toPoints(series) {
  return (series ?? []).map((value, index) => ({ index, value }));
}

function ProgressChart({ percent }) {
  if (!Number.isFinite(percent)) return null;
  const used = Math.min(Math.max(percent, 0), 100);
  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <BarChart
        layout="vertical"
        data={[{ name: "ratio", used, rest: 100 - used }]}
        margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
      >
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis type="category" dataKey="name" hide />
        <Bar
          dataKey="used"
          stackId="ratio"
          fill={WHITE}
          barSize={16}
          radius={[8, 0, 0, 8]}
          {...chartAnimation()}
        />
        <Bar
          dataKey="rest"
          stackId="ratio"
          fill={WHITE_FILL}
          barSize={16}
          radius={[0, 8, 8, 0]}
          {...chartAnimation()}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

function ForecastChart({ seriesList }) {
  const data = useMemo(() => {
    const [first = [], second = []] = seriesList ?? [];
    const length = Math.max(first.length, second.length);
    return Array.from({ length }, (_, index) => ({
      index,
      first: first[index],
      second: second[index],
    }));
  }, [seriesList]);

  if (data.length < 2) return <Box sx={{ height: CHART_HEIGHT }} />;

  const all = data.flatMap((d) => [d.first, d.second]).filter(Number.isFinite);
  const domain = zoomDomain(all, 0.5, 0.5);

  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <LineChart data={data} margin={CHART_MARGIN}>
        <XAxis dataKey="index" hide />
        <YAxis domain={domain} hide />
        <Line
          type="monotone"
          dataKey="first"
          stroke={WHITE}
          strokeWidth={2.5}
          strokeDasharray="5 4"
          dot={false}
          activeDot={false}
          {...chartAnimation()}
        />
        <Line
          type="monotone"
          dataKey="second"
          stroke={WHITE_SOFT}
          strokeWidth={2.5}
          strokeDasharray="5 4"
          dot={false}
          activeDot={false}
          {...chartAnimation()}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function TrendChart({ type, series }) {
  const data = useMemo(() => toPoints(series), [series]);

  // Not enough points to draw a trend — keep the card height stable.
  if (data.length < 2) return <Box sx={{ height: CHART_HEIGHT }} />;

  const values = data.map((d) => d.value);

  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      {type === "bar" ? (
        <BarChart data={data} margin={CHART_MARGIN}>
          <XAxis dataKey="index" hide />
          <YAxis domain={zoomDomain(values, 1, 0.15)} hide />
          <Bar dataKey="value" radius={[3, 3, 0, 0]} {...chartAnimation()}>
            {data.map((point) => (
              <Cell
                key={point.index}
                fill={point.index === data.length - 1 ? WHITE : WHITE_SOFT}
              />
            ))}
          </Bar>
        </BarChart>
      ) : type === "line" ? (
        <LineChart data={data} margin={CHART_MARGIN}>
          <XAxis dataKey="index" hide />
          <YAxis domain={zoomDomain(values, 0.4, 0.4)} hide />
          <Line
            type="monotone"
            dataKey="value"
            stroke={WHITE}
            strokeWidth={2.5}
            dot={false}
            activeDot={false}
            {...chartAnimation()}
          />
        </LineChart>
      ) : (
        <AreaChart data={data} margin={CHART_MARGIN}>
          <XAxis dataKey="index" hide />
          <YAxis domain={zoomDomain(values, 1.2, 0.3)} hide />
          <Area
            type={type === "step" ? "stepAfter" : "monotone"}
            dataKey="value"
            stroke={WHITE}
            strokeWidth={2}
            fill={WHITE_FILL}
            dot={false}
            activeDot={false}
            {...chartAnimation()}
          />
        </AreaChart>
      )}
    </ResponsiveContainer>
  );
}

function MiniChart({ type, series, seriesList, percent }) {
  if (type === "progress") return <ProgressChart percent={percent} />;
  if (type === "forecast") return <ForecastChart seriesList={seriesList} />;
  return <TrendChart type={type} series={series} />;
}

/**
 * Props:
 *  - label: box title (e.g. "Demand Deposits").
 *  - value: already-formatted headline string (e.g. "₹168").
 *  - valueGroup: optional [{ caption, value }] shown side by side instead of
 *    `value` (used by the forecast card).
 *  - type: "area" | "bar" | "line" | "step" | "progress" | "forecast".
 *  - series: number[] oldest → latest (every type except progress/forecast).
 *  - seriesList: number[][] — two series for "forecast".
 *  - percent: number (0–100) — used by "progress".
 *  - tag: short text pill on the right of the value (hidden when empty).
 *  - gradient: [startColor, endColor] for the card background.
 *  - searchId: value for the data-search-id hook the header search scrolls to.
 */
export default function KpiStatCard({
  label,
  value,
  valueGroup,
  type,
  series,
  seriesList,
  percent,
  tag,
  gradient,
  searchId,
}) {
  return (
    <Box
      data-search-id={searchId}
      sx={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        height: "100%",
        minWidth: 0,
        minHeight: 168,
        p: 2,
        borderRadius: RADIUS.md,
        color: WHITE,
        background: `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})`,
        boxShadow: `0 8px 20px ${gradient[1]}33`,
      }}
    >
      <Box>
        <Typography
          sx={{ fontSize: 13, fontWeight: 600, opacity: 0.92 }}
          noWrap
        >
          {label}
        </Typography>

        {/* Value on the left, tag on the right. If the card is too narrow for
            both, the tag drops to its own right-aligned line instead of being
            cut off. */}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            columnGap: 1,
            rowGap: 0.75,
            minHeight: 36,
            mt: 0.5,
          }}
        >
          {valueGroup ? (
            <Stack direction="row" spacing={2}>
              {valueGroup.map((item) => (
                <Box key={item.caption} sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{ fontSize: 11, lineHeight: 1.2, opacity: 0.85 }}
                    noWrap
                  >
                    {item.caption}
                  </Typography>
                  <Typography
                    sx={{ fontSize: 17, fontWeight: 700, lineHeight: 1.3 }}
                    noWrap
                  >
                    {item.value}
                  </Typography>
                </Box>
              ))}
            </Stack>
          ) : (
            <Typography
              sx={{ fontSize: 22, fontWeight: 700, lineHeight: 1.3 }}
              noWrap
            >
              {value}
            </Typography>
          )}

          {tag && (
            <Typography
              component="span"
              noWrap
              sx={{
                ml: "auto",
                maxWidth: "100%",
                px: 1.25,
                py: 0.4,
                borderRadius: 999,
                bgcolor: "rgba(255,255,255,0.2)",
                fontSize: 12,
                fontWeight: 600,
                lineHeight: 1.3,
              }}
            >
              {tag}
            </Typography>
          )}
        </Box>
      </Box>

      <Box sx={{ mt: 1 }}>
        <MiniChart
          type={type}
          series={series}
          seriesList={seriesList}
          percent={percent}
        />
      </Box>
    </Box>
  );
}

/* ---------------------------------------------------------------------- */
/*  common.jsx — small, chart-agnostic building blocks                     */
/*  GlassPanel, PanelHeader, MiniSelect, SectionHeader, BackButton, plus    */
/*  shared style tokens. The actual page (API call, loading/error states,  */
/*  renders <DepositsLoansDashboard />) is DashboardPage.jsx.              */
/*  Every panel/chart component imports one or more of these. Grouped in   */
/*  one file on purpose: each one is 10-30 lines, and splitting them into  */
/*  separate files just made them harder to find without cutting any       */
/*  real complexity.                                                      */
/* ---------------------------------------------------------------------- */

import React from "react";
import {
  Box,
  Button,
  GlobalStyles,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import { glass } from "../../theme/themePrimitives"; // adjust path to match your project structure

/* ---- style tokens ------------------------------------------------------ */

export const textPrimarySx = { color: "text.primary" };
export const textSecondarySx = { color: "text.secondary" };
export const RADIUS = { lg: "20px", md: "16px", sm: "12px" };

/* ---- GlassPanel ---------------------------------------------------------
 * Shared card surface every panel sits on.
 * Props: selected (bool, reserved for a click-to-highlight state),
 *        onClick (fn, makes the whole panel clickable), sx (overrides). */

export function GlassPanel({ children, sx, selected, onClick, clickable = false, ...props }) {
  const theme = useTheme();

  return (
    <Box
      elevation={0}
      onClick={onClick}
      sx={{
        p: 2.5,
        borderRadius: RADIUS.lg,
        height: "100%",
        // Exact match to the Select dropdown's Paper: MUI's Menu/Popover
        // uses theme.palette.background.paper (= glass.panel(0.25)) with
        // no backdrop blur and no border — just its default elevation-8
        // shadow. This is that same recipe, not an approximation of it.
        background: glass.panel(0.25),
        backdropFilter: "blur(5px)",
        boxShadow: theme.shadows[4],
        cursor: clickable ? "pointer" : "default",
        transition:
          "box-shadow 0.25s ease, transform 0.25s ease, border-color 0.2s ease",
        ...sx,
      }}
      {...props}
    >
      {children}
    </Box>
  );
}

/* ---- PanelHeader ---------------------------------------------------------
 * Icon chip + title + right-aligned action slot, used by every panel.
 * Props: icon (MUI icon component), title (string), action (node), iconColor. */

export function PanelHeader({ icon: Icon, title, action, iconColor }) {
  const theme = useTheme();
  const color = iconColor || theme.palette.primary.main;

  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      flexWrap="wrap"
      rowGap={1}
      sx={{ mb: 2 }}
    >
      <Stack direction="row" alignItems="center" spacing={1.25}>
        {Icon && (
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: RADIUS.sm,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: alpha(color, 0.14),
              color,
              flexShrink: 0,
            }}
          >
            <Icon sx={{ fontSize: 19 }} />
          </Box>
        )}
        <Typography
          sx={{
            ...textPrimarySx,
            fontWeight: 700,
            fontSize: 15,
            letterSpacing: 0.1,
          }}
        >
          {title}
        </Typography>
      </Stack>
      {action}
    </Stack>
  );
}

/* ---- MiniSelect -----------------------------------------------------------
 * Small pill dropdown, reused for every filter/option control.
 * Props: options (string[]), value (string), onChange (fn). */

export function MiniSelect({ options, value, onChange }) {
  const theme = useTheme();

  return (
    <Select
      size="small"
      value={value}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => onChange(e.target.value)}
      sx={{
        ...textPrimarySx,
        fontSize: 13,
        fontWeight: 600,
        borderRadius: RADIUS.sm,
        background: glass.panel(0.5),
        backdropFilter: "blur(12px) saturate(160%)",
        "& .MuiOutlinedInput-notchedOutline": {
          border: `1px solid ${glass.border}`,
        },
        "& .MuiSelect-select": { py: 0.75, pr: 4 },
      }}
    >
      {options.map((opt) => (
        <MenuItem
          key={opt}
          value={opt}
          sx={{ fontSize: 13, fontFamily: theme.typography.fontFamily }}
        >
          {opt}
        </MenuItem>
      ))}
    </Select>
  );
}

/* ---- SectionHeader ---------------------------------------------------------
 * Slim accent + title + caption + fading rule, introduces a group of panels.
 * Props: title (string), caption (optional string). */

export function SectionHeader({ title, caption }) {
  const theme = useTheme();

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.25}
      sx={{ mt: 1.5, pl: 0.25 }}
    >
      <Box
        sx={{
          width: 4,
          height: 22,
          borderRadius: "999px",
          bgcolor: theme.palette.primary.main,
          flexShrink: 0,
        }}
      />
      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            ...textPrimarySx,
            fontSize: { xs: 15, md: 16.5 },
            fontWeight: 600,
            lineHeight: 1.3,
          }}
        >
          {title}
        </Typography>
        {caption && (
          <Typography
            sx={{ ...textSecondarySx, fontSize: 11.5, fontWeight: 500 }}
          >
            {caption}
          </Typography>
        )}
      </Box>
      <Box
        sx={{
          flex: 1,
          height: "1px",
          ml: 1,
          background: `linear-gradient(90deg, ${alpha(theme.palette.text.primary, 0.12)}, transparent)`,
          display: { xs: "none", sm: "block" },
        }}
      />
    </Stack>
  );
}

/* ---- BackButton -----------------------------------------------------------
 * "Back" pill used to leave a drill-down. Purely presentational.
 * Props: onBack (fn). */

export function BackButton({ onBack }) {
  const theme = useTheme();

  return (
    <Button
      size="small"
      onClick={(e) => {
        e.stopPropagation();
        onBack();
      }}
      startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 16 }} />}
      sx={{
        textTransform: "none",
        fontWeight: 700,
        fontSize: 12.5,
        borderRadius: RADIUS.sm,
        color: theme.palette.primary.main,
        bgcolor: alpha(theme.palette.primary.main, 0.1),
        "&:hover": { bgcolor: alpha(theme.palette.primary.main, 0.18) },
      }}
    >
      Back
    </Button>
  );
}


/* ---- DashboardScrollbarStyles ---------------------------------------------
 * Custom page & container scrollbar matching the glassmorphic banking theme.
 * Scoped to the dashboard lifecycle — cleans up automatically on unmount. */

export function DashboardScrollbarStyles() {
  const theme = useTheme();
  const trackBg = alpha(theme.palette.text.primary, 0.04);
  const thumbBg = alpha(theme.palette.primary.main, 0.28);
  const thumbHoverBg = alpha(theme.palette.primary.main, 0.52);
  const thumbActiveBg = alpha(theme.palette.primary.main, 0.72);

  return (
    <GlobalStyles
      styles={{
        "html, body, *": {
          overFlow: "hidden"
        },
        "html, body, *": {
          scrollbarWidth: "thin",
          scrollbarColor: `${thumbBg} ${trackBg}`,
        },
        "::-webkit-scrollbar": {
          width: "8px",
          height: "8px",
        },
        "::-webkit-scrollbar-track": {
          background: trackBg,
          borderRadius: "999px",
        },
        "::-webkit-scrollbar-thumb": {
          backgroundColor: thumbBg,
          borderRadius: "999px",
          border: "2px solid transparent",
          backgroundClip: "content-box",
          transition: "background-color 0.2s ease",
        },
        "::-webkit-scrollbar-thumb:hover": {
          backgroundColor: thumbHoverBg,
        },
        "::-webkit-scrollbar-thumb:active": {
          backgroundColor: thumbActiveBg,
        },
        "::-webkit-scrollbar-corner": {
          background: "transparent",
        },
      }}
    />
  );
}












/* ---------------------------------------------------------------------- */
/*  DashboardOverview.jsx                                                  */
/*  Top box of the dashboard — ONE panel holding two rows:                 */
/*    Row 1: "Welcome {first name}!" (left) + search field (right).        */
/*    Row 2: KPI cards in an auto-sliding row (5 visible, the rest slide). */
/*                                                                         */
/*  Card values, tags and charts are derived from the trend-data and       */
/*  forecast-data sections already loaded by DashboardPage (see            */
/*  kpiCards.js); nothing new is fetched here.                             */
/*                                                                         */
/*  Search: the field lists dashboard elements (these KPI cards + the      */
/*  panels passed in as `panelSearchItems`); picking one scrolls to it.    */
/* ---------------------------------------------------------------------- */

import React, { useCallback, useMemo } from "react";
import { useSelector } from "react-redux";
import { Box, GlobalStyles, Typography } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { GlassPanel, textPrimarySx, textSecondarySx } from "./Common";
import DashboardSearchField from "./DashboardSearchField";
import KpiCardSlider from "./KpiCardSlider";
import KpiStatCard from "./KpiStatCard";
import { buildKpiCards } from "./kpiCards";
import { kpiSearchId, scrollToSearchTarget } from "./dashboardSearch";
import InfoIcon from "@mui/icons-material/Info";

const AUTO_SLIDE_MS = 4000;

const capitalize = (text) =>
  text ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase() : "";

/**
 * First name from the auth user. Tries explicit first-name fields, then the
 * first word of a full-name style field. Adjust the field list here if your
 * user object uses different names.
 */
function getFirstName(user) {
  if (!user || typeof user !== "object") return "";
  const explicit = user.firstName ?? user.first_name ?? user.firstname;
  const raw =
    typeof explicit === "string" && explicit.trim()
      ? explicit
      : ([user.fullName, user.name, user.userName, user.username].find(
          (v) => typeof v === "string" && v.trim(),
        ) ?? "");
  return capitalize(raw.trim().split(/\s+/)[0]);
}

/**
 * Props:
 *  - trendSections: mapped trend-data sections (previous days).
 *  - forecastSections: mapped forecast-data sections (future days).
 *  - casaPercent: CASA ratio as a percentage (0–100) or null — data.casaGauge.value.
 *  - casaBands: { low, high } or null — data.casaGauge.bands (CASA tag text).
 *  - panelSearchItems: searchable panels (see buildPanelSearchItems).
 *  - searchRootRef: ref to the dashboard root the search scrolls inside.
 */
export default function DashboardOverview({
  trendSections,
  forecastSections,
  casaPercent,
  casaBands,
  panelSearchItems,
  searchRootRef,
}) {
  const theme = useTheme();
  const user = useSelector((state) => state.auth.user);
  const firstName = getFirstName(user);

  const cards = useMemo(
    () =>
      buildKpiCards({
        trendSections,
        forecastSections,
        casaPercent,
        casaBands,
      }),
    [trendSections, forecastSections, casaPercent, casaBands],
  );

  // Everything the search can find: these cards first, then the panels.
  const searchItems = useMemo(
    () => [
      ...cards.map((card) => ({
        id: kpiSearchId(card.id),
        title: card.label,
        subtitle: "Summary card",
        kind: "Card",
      })),
      ...(panelSearchItems ?? []),
    ],
    [cards, panelSearchItems],
  );

  const handleSelect = useCallback(
    (item) => scrollToSearchTarget(searchRootRef.current, item.id),
    [searchRootRef],
  );

  return (
    <GlassPanel sx={{ p: { xs: 2, md: 3 } }}>
      {/* Outline flash on the element the search just jumped to. */}
      <GlobalStyles
        styles={`
          @keyframes dashboard-search-flash {
            0%, 65% { outline-color: ${alpha(theme.palette.primary.main, 0.9)}; }
            100%    { outline-color: transparent; }
          }
          [data-search-flash="true"] {
            outline: 3px solid transparent;
            outline-offset: 4px;
            animation: dashboard-search-flash 1.6s ease-out;
          }
        `}
      />

      {/* Row 1 — welcome + search */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          alignItems: { xs: "flex-start", sm: "center" },
          justifyContent: "space-between",
          gap: 2,
          mb: 1.5,
        }}
      >
        <Typography
          component="h1"
          sx={{
            ...textPrimarySx,
            fontSize: { xs: 22, md: 28 },
            fontWeight: 700,
            lineHeight: 1.2,
          }}
        >
          {firstName ? `Welcome ${firstName}!` : "Welcome!"}
        </Typography>

        <DashboardSearchField items={searchItems} onSelect={handleSelect} />
      </Box>

      {/* Full-width corporate callout strip (Option 2) */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          width: "100%",
          px: 1.75,
          py: 1,
          mb: 2.5,
          borderLeft: `4px solid ${theme.palette.primary.main}`,
          bgcolor: alpha(theme.palette.primary.main, 0.08),
          borderRadius: "0 8px 8px 0",
        }}
      >
        <InfoIcon sx={{ fontSize: 18, color: "primary.main", flexShrink: 0 }} />
        <Typography
          variant="body2"
          sx={{
            color: "text.primary",
            fontWeight: 600,
            fontSize: 13.5,
          }}
        >
          Note: All figures are in crores (₹ Cr)
        </Typography>
      </Box>

      {/* Row 2 — KPI cards */}
      <KpiCardSlider autoSlideMs={AUTO_SLIDE_MS}>
        {cards.map((card) => (
          <KpiStatCard
            key={card.id}
            label={card.label}
            value={card.value}
            valueGroup={card.valueGroup}
            type={card.type}
            series={card.series}
            seriesList={card.seriesList}
            percent={card.percent}
            tag={card.tag}
            gradient={card.gradient}
            searchId={kpiSearchId(card.id)}
          />
        ))}
      </KpiCardSlider>
    </GlassPanel>
  );
}














/* ---------------------------------------------------------------------- */
/*  KpiCardSlider.jsx                                                      */
/*  Horizontal card slider: scroll-snap track + arrow buttons + auto-slide.*/
/*                                                                         */
/*  - Cards visible: 2 (phone), 3 (tablet), 5 (desktop). With 6 cards the  */
/*    sixth sits off-screen until the slider moves.                        */
/*  - Auto-slide moves one card every `autoSlideMs`, wraps back to the     */
/*    start at the end, and pauses on hover / focus / touch, when the tab  */
/*    is hidden, or when the user prefers reduced motion.                  */
/*  - Arrows hide at either end; swipe / trackpad scrolling also works.    */
/*  Children are the cards; each one is wrapped to get its width + snap.   */
/* ---------------------------------------------------------------------- */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Box, IconButton } from "@mui/material";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

const GAP = "16px";
const CARD_BASIS = {
  xs: `calc((100% - ${GAP}) / 2)`,
  md: `calc((100% - 2 * ${GAP}) / 3)`,
  lg: `calc((100% - 4 * ${GAP}) / 5)`,
};

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function ArrowButton({ direction, visible, onClick }) {
  const isPrev = direction === "prev";
  return (
    <IconButton
      size="small"
      aria-label={isPrev ? "Previous cards" : "Next cards"}
      onClick={onClick}
      tabIndex={visible ? 0 : -1}
      sx={{
        position: "absolute",
        top: "50%",
        [isPrev ? "left" : "right"]: -10,
        transform: "translateY(-50%)",
        zIndex: 2,
        bgcolor: "background.paper",
        color: "text.primary",
        boxShadow: 3,
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? "auto" : "none",
        transition: "opacity 0.2s ease",
        "&:hover": { bgcolor: "background.paper", filter: "brightness(0.96)" },
      }}
    >
      {isPrev ? <ChevronLeftRoundedIcon /> : <ChevronRightRoundedIcon />}
    </IconButton>
  );
}

/**
 * Props:
 *  - children: the cards.
 *  - autoSlideMs: interval between automatic slides; 0 turns auto-slide off.
 */
export default function KpiCardSlider({ children, autoSlideMs = 4000 }) {
  const trackRef = useRef(null);
  const pausedRef = useRef(false);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const cards = React.Children.toArray(children);

  const updateEdges = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanPrev(el.scrollLeft > 1);
    setCanNext(el.scrollLeft < maxScroll - 1);
  }, []);

  const scrollByCard = useCallback((direction) => {
    const el = trackRef.current;
    const firstCard = el?.firstElementChild;
    if (!firstCard) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({
      left: direction * (firstCard.getBoundingClientRect().width + gap),
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, []);

  // Keep arrow visibility correct on resize and when the card count changes.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;
    updateEdges();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateEdges, cards.length]);

  // Auto-slide.
  useEffect(() => {
    if (!autoSlideMs || prefersReducedMotion()) return undefined;

    const timer = window.setInterval(() => {
      const el = trackRef.current;
      if (!el || pausedRef.current || document.hidden) return;

      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 1) return; // everything already fits
      if (el.scrollLeft >= maxScroll - 1) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        scrollByCard(1);
      }
    }, autoSlideMs);

    return () => window.clearInterval(timer);
  }, [autoSlideMs, scrollByCard]);

  const pause = () => {
    pausedRef.current = true;
  };
  const resume = () => {
    pausedRef.current = false;
  };

  return (
    <Box
      sx={{ position: "relative"}}
      onPointerEnter={pause}
      onPointerLeave={resume}
      onFocus={pause}
      onBlur={resume}
    >
      <ArrowButton
        direction="prev"
        visible={canPrev}
        onClick={() => scrollByCard(-1)}
      />

      <Box
        ref={trackRef}
        onScroll={updateEdges}
        sx={{
          display: "flex",
          columnGap: GAP,
          overflowX: "auto",
          scrollSnapType: "x mandatory",
          // Room for the cards' shadows, which overflow-x would otherwise clip.
          py: 1.5,
          my: -1.5,
          px: 1,
          scrollPaddingInline: "8px",
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        {cards.map((card) => (
          <Box
            key={card.key}
            sx={{
              flexGrow: 0,
              flexShrink: 0,
              flexBasis: CARD_BASIS,
              minWidth: 0,
              scrollSnapAlign: "start",
            }}
          >
            {card}
          </Box>
        ))}
      </Box>

      <ArrowButton
        direction="next"
        visible={canNext}
        onClick={() => scrollByCard(1)}
      />
    </Box>
  );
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
        transition: "transform 0.25s ease, box-shadow 0.25s ease",
        position: "relative",
        
        "&:hover": {
          transform: "translateY(-7px) scale(1.02)",
          boxShadow: `0 12px 28px ${gradient[1]}55`,
          zIndex: 1,
        },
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

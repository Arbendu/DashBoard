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
import { GlassPanel, textPrimarySx } from "./Common";
import DashboardSearchField from "./DashboardSearchField";
import KpiCardSlider from "./KpiCardSlider";
import KpiStatCard from "./KpiStatCard";
import { buildKpiCards } from "./kpiCards";
import { kpiSearchId, scrollToSearchTarget } from "./dashboardSearch";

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
          mb: 2.5,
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

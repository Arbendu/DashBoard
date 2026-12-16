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
      sx={{ position: "relative" }}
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
          py: 1,
          my: -1,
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

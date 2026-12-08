import { PORTFOLIO_RESOURCES } from "./portfolio-resources.js";

const TRAINING_IDS = /\b(?:free_academy|ai_builder|funnel_program|portfolio_program)\b/gi;

export function finalizePortfolioResponse(content, mode) {
  let clean = String(content || "").trim();
  if (!clean || clean.length > 4_000) {
    throw new Error("Kat's chat returned an invalid response.");
  }

  let intakeStage;
  let hasStageMarker = false;
  if (mode === "lexi") {
    const marker = clean.match(/\[\[LEXI_(COLLECTING|REVIEW|COMPLETE|GUIDE)\]\]\s*$/);
    hasStageMarker = Boolean(marker);
    intakeStage = marker?.[1]?.toLowerCase() || "collecting";
    clean = clean
      .replace(/\s*\[\[LEXI_(?:COLLECTING|REVIEW|COMPLETE|GUIDE)\]\]\s*$/, "")
      .trim();
    clean = clean.replace(/^\s*(?:\[\[)?LEXI_[A-Z]+(?:\]\])?\s*$/gm, "").trim();
    if (!clean) throw new Error("Kat's chat returned an empty response.");
  }

  const resourceMarker = clean.match(/\[\[RESOURCES:\s*([a-z0-9_, ]{1,120})\]\]\s*$/i);
  const ids = new Set(resourceMarker?.[1].split(",").map(id => id.trim().toLowerCase()) || []);
  const answering = !/[?？]/.test(clean);
  if (mode === "lexi" && !hasStageMarker && answering) {
    for (const matched of clean.matchAll(TRAINING_IDS)) ids.add(matched[0].toLowerCase());
    if (ids.size) intakeStage = "guide";
  }
  const resources = [...ids]
    .filter(id => Object.hasOwn(PORTFOLIO_RESOURCES, id))
    .slice(0, 2)
    .map(id => {
      const { label, url, affiliate } = PORTFOLIO_RESOURCES[id];
      return { label, url, affiliate: Boolean(affiliate) };
    });
  clean = clean.replace(/\s*\[\[RESOURCES:[^\]\n]*\]\]/gi, "").trim();
  clean = clean.replace(TRAINING_IDS, id => PORTFOLIO_RESOURCES[id.toLowerCase()].title);
  if (!clean) throw new Error("Kat's chat returned an empty response.");

  return {
    content: clean,
    ...(resources.length ? { resources } : {}),
    ...(mode === "lexi"
      ? { intakeStage, handoffReady: intakeStage === "complete" }
      : {}),
  };
}

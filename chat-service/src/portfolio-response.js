export function finalizePortfolioResponse(content, mode) {
  let clean = String(content || "").trim();
  if (!clean || clean.length > 4_000) {
    throw new Error("Kat's chat returned an invalid response.");
  }

  let intakeStage;
  if (mode === "lexi") {
    const marker = clean.match(/\[\[LEXI_(COLLECTING|REVIEW|COMPLETE)\]\]\s*$/);
    intakeStage = marker?.[1]?.toLowerCase() || "collecting";
    clean = clean
      .replace(/\s*\[\[LEXI_(?:COLLECTING|REVIEW|COMPLETE)\]\]\s*$/, "")
      .trim();
    if (!clean) throw new Error("Kat's chat returned an empty response.");
  }

  return {
    content: clean,
    ...(mode === "lexi"
      ? { intakeStage, handoffReady: intakeStage === "complete" }
      : {}),
  };
}

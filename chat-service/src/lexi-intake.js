import { PORTFOLIO_RESOURCES } from "./portfolio-resources.js";

export const MAX_INTAKE_QUESTIONS = 3;

export function getLexiIntakeState(payload) {
  return {
    questions: Number.isInteger(payload?.intakeQuestions)
      ? Math.min(MAX_INTAKE_QUESTIONS, Math.max(0, payload.intakeQuestions))
      : 0,
    stage: payload?.intakeStage === "review" ? "review" : "collecting",
  };
}

export function describeIntakeState(state) {
  const remaining = MAX_INTAKE_QUESTIONS - state.questions;
  return `Intake questions left in this conversation: ${remaining}. Previous stage: ${state.stage}. At zero, ask no intake questions. You may still offer a project recap with the available facts and invite confirmation.`;
}

export function applyLexiIntakeLimit(reply, state) {
  if (reply.intakeStage === "complete" && state.stage !== "review") {
    return {
      ...reply,
      content: "You can take the next step below. If you’d like me to summarize the inquiry first, say so here.",
      resources: reply.resources?.length ? reply.resources : [PORTFOLIO_RESOURCES.consultancy],
      intakeStage: "guide",
      handoffReady: false,
      intakeQuestions: state.questions,
    };
  }

  const collecting = reply.intakeStage === "collecting";
  if (collecting && state.questions >= MAX_INTAKE_QUESTIONS) {
    return {
      ...reply,
      content: "Here’s the next step based on what you’ve shared so far.",
      resources: reply.resources?.length ? reply.resources : [PORTFOLIO_RESOURCES.consultancy],
      intakeStage: "guide",
      intakeQuestions: state.questions,
    };
  }

  return {
    ...reply,
    intakeQuestions: state.questions + Number(collecting),
  };
}

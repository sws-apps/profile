import { PORTFOLIO_RESOURCES } from "./portfolio-resources.js";

export const MAX_INTAKE_QUESTIONS = 3;
const TRAINING_LINKS = new Set(
  ["free_academy", "programs", "ai_builder", "funnel_program", "portfolio_program"]
    .map(id => PORTFOLIO_RESOURCES[id].url),
);

export function getLexiIntakeState(payload, messages = []) {
  return {
    firstReply: !messages.some(message => message.role === "assistant"),
    questions: Number.isInteger(payload?.intakeQuestions)
      ? Math.min(MAX_INTAKE_QUESTIONS, Math.max(0, payload.intakeQuestions))
      : 0,
    stage: payload?.intakeStage === "review" ? "review" : "collecting",
  };
}

export function describeIntakeState(state) {
  const remaining = MAX_INTAKE_QUESTIONS - state.questions;
  const opening = state.firstReply ? " This is the opening reply. Do not recommend or include links." : "";
  return `Intake questions left in this conversation: ${remaining}. Previous stage: ${state.stage}. At zero, ask no intake questions. You may still offer a project recap with the available facts and invite confirmation.${opening}`;
}

export function applyLexiIntakeLimit(reply, state) {
  const { resources = [], ...replyWithoutResources } = reply;
  if (reply.intakeStage === "complete" && state.stage !== "review") {
    return {
      ...replyWithoutResources,
      content: "I can summarize what you’ve shared so far before we continue.",
      intakeStage: "guide",
      handoffReady: false,
      intakeQuestions: state.questions,
    };
  }

  const collecting = reply.intakeStage === "collecting";
  if (collecting && state.questions >= MAX_INTAKE_QUESTIONS) {
    return {
      ...replyWithoutResources,
      content: "Thanks for sharing what you can. You can tell me when you’re ready to recap the inquiry or narrow down what you’d like help with.",
      intakeStage: "guide",
      intakeQuestions: state.questions,
    };
  }

  const training = reply.intakeStage === "training";
  const canShare = !state.firstReply && (training || reply.intakeStage === "guide");
  const links = canShare ? resources.filter(resource => TRAINING_LINKS.has(resource.url) === training) : [];
  return {
    ...replyWithoutResources,
    ...(links.length ? { resources: links } : {}),
    intakeQuestions: state.questions + Number(collecting),
  };
}

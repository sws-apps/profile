export const MAX_INTAKE_QUESTIONS = 3;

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
      // Ignore an early completion marker, but keep the useful answer to the
      // visitor's latest request. A stage marker alone never triggers handoff.
      intakeStage: "guide",
      handoffReady: false,
      intakeQuestions: state.questions,
    };
  }

  const collecting = reply.intakeStage === "collecting";
  if (collecting && state.questions >= MAX_INTAKE_QUESTIONS) {
    return {
      ...replyWithoutResources,
      intakeStage: "guide",
      intakeQuestions: state.questions,
    };
  }

  const canShare = !state.firstReply && reply.intakeStage === "guide";
  return {
    ...replyWithoutResources,
    ...(canShare && resources.length ? { resources } : {}),
    intakeQuestions: state.questions + Number(collecting),
  };
}

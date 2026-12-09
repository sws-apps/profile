const CONVERSATION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function startChatTurn(database, conversationId, mode, message, languageFlag = null) {
  // Older cached pages do not carry the ID or show the logging disclosure.
  if (typeof conversationId !== "string" || !CONVERSATION_ID.test(conversationId)) return null;
  const result = await database.prepare(
    "INSERT INTO chat_turns (conversation_id, assistant, visitor_message, language_flag) VALUES (?, ?, ?, ?) RETURNING id",
  ).bind(conversationId, mode, message, languageFlag).first();
  if (!result) throw new Error("Could not save the chat message.");
  return result.id;
}

export async function finishChatTurn(database, id, reply = null) {
  if (id === null) return;
  await database.prepare(`
    UPDATE chat_turns
    SET assistant_reply = ?,
        intake_stage = ?,
        resources_json = ?,
        status = ?,
        finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    WHERE id = ? AND status = 'pending'
  `).bind(
    reply?.content ?? null,
    reply?.intakeStage ?? null,
    reply?.resources?.length ? JSON.stringify(reply.resources) : null,
    reply ? "replied" : "unavailable",
    id,
  ).run();
}

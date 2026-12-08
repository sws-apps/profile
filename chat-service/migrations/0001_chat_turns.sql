CREATE TABLE chat_turns (
  id INTEGER PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  finished_at TEXT,
  assistant TEXT NOT NULL CHECK (assistant IN ('lexi', 'kat')),
  visitor_message TEXT NOT NULL,
  assistant_reply TEXT,
  intake_stage TEXT,
  resources_json TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'replied', 'unavailable'))
);

CREATE INDEX chat_turns_conversation ON chat_turns(conversation_id, id);

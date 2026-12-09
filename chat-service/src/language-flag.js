const PROFANITY = /\b(?:fuck(?:er|ers|ing|ed|s)?|shit(?:ty|ting|s)?|bullshit|bitch(?:es)?|bastard(?:s)?|asshole(?:s)?|motherfucker(?:s)?|damn(?:ed)?|crap)\b/i;
const PERSONAL_ATTACK = /\b(?:idiot|moron|stupid|dumbass|jackass)\b/i;

// This is a private conversation-log marker, not a moderation verdict.
// Keep the match list narrow so ordinary blunt feedback is not mislabeled.
export function flagVisitorLanguage(message = "") {
  if (PROFANITY.test(message)) return "profanity";
  if (PERSONAL_ATTACK.test(message)) return "personal_attack";
  return null;
}

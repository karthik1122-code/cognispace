// Reads the owner and the deadline out of a line of notes. Used by the API and by the live page on the site.
// "Priya to redesign X by Friday", "Arjun: run the test", "Ana will send it by 21 Nov"
const OWNER = /^([A-Z][a-zA-Z]+(?: [A-Z][a-zA-Z]+)?)(?::\s+|\s+(?:to|will|should|must)\s+)/;
const DUE = /\b(?:by|before|due|until)\s+((?:next\s+)?(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|tonight|end of (?:the )?(?:day|week|month)|eod|eow|\d{1,2}(?:st|nd|rd|th)?\s+[A-Z][a-z]{2,8}|[A-Z][a-z]{2,8}\s+\d{1,2}(?:st|nd|rd|th)?)\b/i;
const NOT_NAMES = new Set(["We", "I", "You", "They", "Need", "Must", "Also", "Then", "Please", "Make", "Remember", "Note", "Todo", "Follow", "Next"]);

/** Owner and deadline written in the line itself, so even without AI a to-do keeps them. */
export function readOwnerAndDue(text) {
  const o = OWNER.exec(text);
  const owner = o && !NOT_NAMES.has(o[1].split(" ")[0]) ? o[1] : "";
  const d = DUE.exec(text);
  const due = d ? d[1].charAt(0).toUpperCase() + d[1].slice(1) : "";
  return { assignee: owner, due };
}

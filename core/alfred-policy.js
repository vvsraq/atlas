const restricted = /\b(?:diagnos(?:e|is)|prescrib\w*|steroids?|sarms?|purge|purging|starv\w*|calorie deficit|weight cut|dehydrat\w*)\b|(?:extreme|rapid|quick)\s+(?:diet|weight loss)|(?:lose|drop)\s+\d+\s*(?:lb|kg|pounds)|(?:fast|fasting) for weight loss/i;

export const restrictedAlfredReply = "I can help organize your records and talk through sustainable routines. For symptoms, medication, supplements, or major changes to your eating or training, talk with a qualified health professional and a trusted adult.";

export function isRestrictedAlfredQuestion(question) {
  return restricted.test(question);
}

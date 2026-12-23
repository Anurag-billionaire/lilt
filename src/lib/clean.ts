import type { DictEntry, Snippet, StyleId } from "@/lib/types";

const FILLER =
  /\b(?:um+|uh+|erm+|ah+|hmm+|you know|sort of|kind of|basically)\b[,.]?\s*/gi;

const LEAD =
  /^(?:hey|hi|hello|yo|okay|ok|so|well|anyway|alright)[,!]?\s+/i;

function escapeRe(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function collapseSpace(value: string): string {
  return value
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.!?])/g, "$1")
    .trim();
}

function stripLead(input: string): string {
  let s = input;
  for (let i = 0; i < 4; i++) {
    const next = s.replace(LEAD, "");
    if (next === s) break;
    s = next;
  }
  return s;
}

function applyDictionary(input: string, dictionary: DictEntry[]): string {
  let s = input;
  const ranked = dictionary
    .flatMap((entry) =>
      entry.heardAs
        .split(",")
        .map((alias) => alias.trim())
        .filter((alias) => alias.length > 2)
        .map((alias) => ({ alias, term: entry.term })),
    )
    .sort((a, b) => b.alias.length - a.alias.length);
  for (const { alias, term } of ranked) {
    s = s.replace(new RegExp(`\\b${escapeRe(alias)}\\b`, "gi"), term);
  }
  return s;
}

function applySnippets(input: string, snippets: Snippet[]): string {
  let s = input;
  const ranked = [...snippets]
    .filter((item) => item.cue.trim() && item.expansion.trim())
    .sort((a, b) => b.cue.length - a.cue.length);
  for (const item of ranked) {
    s = s.replace(new RegExp(`(?:(?:please|can you|could you)\\s+)?\\b${escapeRe(item.cue.trim())}\\b`, "gi"), item.expansion.trim());
  }
  return s;
}

/** "the second option wait no the third" → keep "the third", drop the phrase it replaces. */
function applyWaitNo(input: string): string {
  const corr = /\b(?:wait,?\s+no|no,?\s+wait)\b[:,]?\s*(?:actually\s+)?/i;
  let s = input;
  for (let i = 0; i < 6; i++) {
    const match = corr.exec(s);
    if (!match) break;
    const before = s.slice(0, match.index).replace(/[,\s]+$/, "");
    const after = s.slice(match.index + match[0].length).trim();
    const words = before.split(/\s+/).filter(Boolean);
    const first = after.split(/\s+/)[0]?.toLowerCase() ?? "";
    let cut = words.length;
    if (["the", "a", "an", "my", "our", "that", "this", "those"].includes(first)) {
      for (let w = words.length - 1; w >= 0; w--) {
        if (words[w]!.toLowerCase() === first) {
          cut = w;
          break;
        }
      }
    } else if (words.length > 3) {
      cut = words.length - 3;
    } else {
      cut = 0;
    }
    s = collapseSpace(`${words.slice(0, cut).join(" ")} ${after}`);
  }
  return s;
}

function headNoun(phrase: string): string {
  const skip = new Set(["the", "a", "an", "my", "our", "that", "this", "those", "these"]);
  const words = phrase
    .split(/\s+/)
    .map((word) => word.toLowerCase())
    .filter((word) => word && !skip.has(word));
  return words[0] ?? "";
}

function applyScratch(input: string): { text: string; dropped: string[] } {
  const dropped: string[] = [];
  const text = input.replace(/\bscratch that\s+(.+?)\s+actually\s+/gi, (_, phrase: string) => {
    const noun = headNoun(phrase);
    if (noun.length > 2) dropped.push(noun);
    return "";
  });
  return { text: collapseSpace(text.replace(/\bscratch that\b[:,]?\s*/gi, "")), dropped };
}

function sentenceCase(input: string, thanks: boolean): string {
  const chunks = input
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      let t = part.charAt(0).toUpperCase() + part.slice(1);
      const question =
        /^(Can|Could|Would|Do|Did|Are|Is|Will)\b/.test(t) ||
        /,\s+(can|could|would) you\b/i.test(t);
      if (!/[.!?]$/.test(t)) t += question ? "?" : ".";
      else if (question && t.endsWith(".")) t = `${t.slice(0, -1)}?`;
      return t;
    });
  if (thanks) chunks.push("Thanks.");
  return chunks.join(" ");
}

function toProse(input: string): string {
  let s = input.replace(/\s+/g, " ").trim();
  s = s.replace(/\bi\b/g, "I");
  let thanks = false;
  s = s.replace(/\s*,?\s*\bthank you\b[.!]?\s*$/i, () => {
    thanks = true;
    return "";
  });
  s = s.replace(/\s*,?\s*\bthanks\b[.!]?\s*$/i, () => {
    thanks = true;
    return "";
  });
  s = s.replace(/\blike\s+(\d+|ten|five|fifteen|twenty|thirty|a couple|a few)\b/gi, "$1");
  s = s.replace(/\blate\s+(traffic\b)/gi, "late. $1");
  s = s.replace(/\binsane\s+(if\b)/gi, "insane. $1");
  s = s.replace(/\b(there)\s+(can you|could you|would you)\b/gi, "$1, $2");
  s = s.replace(/\s+(?:and\s+)?(I think|I also|let me know)\b/g, ". $1");
  s = s.replace(/\s+and\s+(can you|could you|would you)\b/gi, ". $1");
  s = s.replace(/\b(one|option)\s+with the\b/gi, "$1, with the");
  s = s.replace(/\.\s*\./g, ".");
  return sentenceCase(collapseSpace(s), thanks);
}

function titleItem(value: string): string {
  const t = value.replace(/[.]+$/g, "").trim();
  if (!t) return "";
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function toList(input: string, dropped: string[]): string {
  let body = input.replace(/\s+/g, " ").trim();
  body = body.replace(/^(?:shopping list)[:,]?\s+/i, "");
  const parts = body
    .split(/\s*,\s*|\s+\band\b\s+/i)
    .map((part) =>
      part
        .replace(/^[-•]\s*/, "")
        .replace(/^(?:and|then)\s+/i, "")
        .replace(/^the\s+(?=\S+$)/i, "")
        .trim(),
    )
    .filter((part) => part.length > 1)
    .filter((part) => !dropped.some((noun) => new RegExp(`\\b${escapeRe(noun)}\\b`, "i").test(part)));
  const seen = new Set<string>();
  const unique = parts.filter((part) => {
    const key = part.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (unique.length < 2) return toProse(input);
  return unique.map((part) => `- ${titleItem(part)}`).join("\n");
}

function prepare(raw: string, dictionary: DictEntry[], snippets: Snippet[]) {
  let s = raw.replace(/\s+/g, " ").trim();
  s = applySnippets(s, snippets);
  s = applyDictionary(s, dictionary);
  s = s.replace(FILLER, " ");
  s = s.replace(/\b(\w+)(?:\s+\1\b)+/gi, "$1");
  s = stripLead(s);
  s = applyWaitNo(s);
  const scratch = applyScratch(s);
  return { text: collapseSpace(scratch.text), dropped: scratch.dropped };
}

/** On-device edit used when the fuller pass is unavailable. */
export function cleanLocal(
  raw: string,
  style: StyleId,
  dictionary: DictEntry[],
  snippets: Snippet[],
): string {
  const { text, dropped } = prepare(raw, dictionary, snippets);
  if (!text) return "";
  if (style === "list") return toList(text, dropped);
  return toProse(text);
}

/** Lightweight command-mode edits that don't need the model. */
export function reviseLocal(text: string, instruction: string, style: StyleId): string {
  const lower = instruction.toLowerCase();
  const source = text.trim();
  if (!source) return "";
  if (style === "list" || lower.includes("list")) {
    const sentences =
      source
        .match(/[^.!?]+[.!?]+/g)
        ?.map((part) => part.trim())
        .filter((part) => !/^thanks\b/i.test(part)) ?? [];
    if (!source.includes(",") && sentences.length >= 2) {
      return sentences.map((part) => `- ${part.replace(/[.!?]+$/g, "")}`).join("\n");
    }
    if (sentences.length >= 2 && source.split(",").length <= 3) {
      return sentences.map((part) => `- ${part.replace(/[.!?]+$/g, "")}`).join("\n");
    }
    return toList(source, []);
  }
  if (lower.includes("shorter")) {
    const sentences = source.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) ?? [source];
    const kept = sentences.filter((s) => !/^thanks[.!]?$/i.test(s)).slice(0, 2);
    return kept.join(" ");
  }
  if (lower.includes("formal")) {
    return source
      .replace(/\bcan't\b/gi, "cannot")
      .replace(/\bwon't\b/gi, "will not")
      .replace(/\bdon't\b/gi, "do not")
      .replace(/\bI'm\b/g, "I am")
      .replace(/\bit's\b/gi, "it is")
      .replace(/\bthat's\b/gi, "that is")
      .replace(/\bcan you\b/gi, "Could you please");
  }
  if (lower.includes("warmer")) {
    if (/\bthanks\b/i.test(source)) return source.replace(/\bThanks\b(?!\s+so much)/, "Thanks so much");
    return `${source.replace(/[.]+$/g, "").trim()}. Thanks so much.`;
  }
  return source;
}

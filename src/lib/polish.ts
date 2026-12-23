import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { StyleId } from "@/lib/types";

const STYLE_GUIDE: Record<StyleId, string> = {
  message:
    "A chat message: short, natural, contractions fine. No greeting or sign-off unless they said one.",
  email:
    "An email body: clear paragraphs separated by a blank line when the thought shifts. Do not invent a subject line or a sign-off.",
  note: "A personal note: clean sentences, light structure, no corporate tone.",
  formal: "Formal writing: complete sentences, no slang, measured tone. Still only what they said.",
  list: "A list. Put each item on its own line starting with '- '. No intro sentence unless they asked for one.",
};

const Input = z.object({
  raw: z.string().trim().min(1).max(4000),
  style: z.enum(["message", "email", "note", "formal", "list"]),
  lang: z.string().trim().min(1).max(40),
  mode: z.enum(["polish", "command"]),
  instruction: z.string().trim().max(200).optional(),
  dictionary: z
    .array(
      z.object({
        term: z.string().trim().min(1).max(64),
        heardAs: z.string().trim().max(120).optional().default(""),
      }),
    )
    .max(24),
  snippets: z
    .array(
      z.object({
        cue: z.string().trim().min(1).max(48),
        expansion: z.string().trim().min(1).max(280),
      }),
    )
    .max(16),
});

export type PolishInput = z.infer<typeof Input>;

export type PolishResponse =
  | { ok: true; text: string }
  | { ok: false; error: string };

function unwrap(text: string): string {
  let t = text.trim();
  if (t.startsWith("```")) {
    t = t.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/, "").trim();
  }
  if (
    (t.startsWith('"') && t.endsWith('"') && t.length > 2) ||
    (t.startsWith("“") && t.endsWith("”") && t.length > 2)
  ) {
    t = t.slice(1, -1).trim();
  }
  return t;
}

function buildPrompt(data: PolishInput): string {
  const dict = data.dictionary
    .map((entry) =>
      entry.heardAs
        ? `- ${entry.term} (might be heard as: ${entry.heardAs})`
        : `- ${entry.term}`,
    )
    .join("\n");
  const snips = data.snippets
    .map((item) => `- When they say "${item.cue}", insert exactly:\n${item.expansion}`)
    .join("\n");
  const shared = [
    `Language: ${data.lang}. Write the result in this language.`,
    `Style: ${STYLE_GUIDE[data.style]}`,
    dict ? `Personal spellings — use these exact forms when the speech refers to them:\n${dict}` : "",
  ].filter(Boolean);

  if (data.mode === "command") {
    return [
      ...shared,
      `Edit instruction: ${data.instruction || "Clean this up."}`,
      "Apply the instruction to the text. Do not add facts that are not implied by the text plus the instruction.",
      `Text:\n${data.raw}`,
    ].join("\n\n");
  }

  return [
    ...shared,
    snips ? `Snippets:\n${snips}` : "",
    `Dictation:\n${data.raw}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

const SYSTEM = `You edit dictated speech into text the speaker would have typed. You never add information they did not say.

Rules:
- Remove fillers (um, uh, like, you know, sort of) unless removing one changes the meaning.
- Honor self-corrections. If they restart or say "wait, no", "scratch that", or "I mean", keep only the corrected thought.
- Fix punctuation, capitalization, and paragraph breaks. Collapse stutters and repeated words.
- Use the personal spellings exactly when the speech refers to those names or terms.
- If they speak a snippet cue, replace only that cue with the snippet text. Do not paraphrase snippets.
- Do not add greetings, sign-offs, subjects, or facts they did not say.
- Output only the finished text. No quotes around it, no preamble, no markdown headings.`;

export const polishDictation = createServerFn({ method: "POST" })
  .validator((input: unknown) => Input.parse(input))
  .handler(async ({ data }): Promise<PolishResponse> => {
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) return { ok: false, error: "Editing is unavailable right now." };
    if (data.mode === "command" && !data.instruction) {
      return { ok: false, error: "Say how you want it changed." };
    }

    try {
      const res = await fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(22000),
        body: JSON.stringify({
          model: "grok-4.5",
          temperature: 0.2,
          max_tokens: 700,
          messages: [
            { role: "system", content: SYSTEM },
            { role: "user", content: buildPrompt(data) },
          ],
        }),
      });
      if (!res.ok) return { ok: false, error: "The edit didn't go through. Showing a simpler cleanup." };
      const body = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = unwrap(body.choices?.[0]?.message?.content ?? "");
      if (!text) return { ok: false, error: "The edit came back empty." };
      return { ok: true, text: text.slice(0, 6000) };
    } catch {
      return { ok: false, error: "The edit didn't go through. Showing a simpler cleanup." };
    }
  });

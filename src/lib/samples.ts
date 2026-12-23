import type { StyleId } from "@/lib/types";

export type Sample = {
  id: string;
  label: string;
  style: StyleId;
  raw: string;
  preview: string;
};

export const SAMPLES: Sample[] = [
  {
    id: "email",
    label: "Follow-up",
    style: "email",
    raw: "hey uh so I wanted to follow up on the proposal we talked about last week um I think we should go with the the second option wait no actually the third one with the phased rollout and can you send it to Priya Natarajan at Andreessen Horowitz by Friday thanks",
    preview:
      "I wanted to follow up on the proposal we talked about last week. I think we should go with the third one, with the phased rollout. Can you send it to Priya Natarajan at Andreessen Horowitz by Friday?",
  },
  {
    id: "late",
    label: "Running late",
    style: "message",
    raw: "yo uh running like ten minutes late traffic is insane um if you're already there can you grab me an oat latte thanks",
    preview:
      "Running ten minutes late. Traffic is insane. If you're already there, can you grab me an oat latte?",
  },
  {
    id: "list",
    label: "Shopping list",
    style: "list",
    raw: "okay shopping list um milk, eggs, sourdough the good one from the bakery, olive oil, and uh those chili crisps we liked, scratch that the sourdough actually the rye",
    preview: "Milk, eggs, olive oil, those chili crisps, and rye.",
  },
];

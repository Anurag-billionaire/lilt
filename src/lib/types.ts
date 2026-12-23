export const STYLES = [
  { id: "message", label: "Message" },
  { id: "email", label: "Email" },
  { id: "note", label: "Note" },
  { id: "formal", label: "Formal" },
  { id: "list", label: "List" },
] as const;

export type StyleId = (typeof STYLES)[number]["id"];

export const LANGS = [
  { id: "en-US", label: "English", name: "English" },
  { id: "en-GB", label: "English (UK)", name: "British English" },
  { id: "es-ES", label: "Spanish", name: "Spanish" },
  { id: "fr-FR", label: "French", name: "French" },
  { id: "de-DE", label: "German", name: "German" },
  { id: "pt-BR", label: "Portuguese", name: "Portuguese" },
  { id: "hi-IN", label: "Hindi", name: "Hindi" },
  { id: "ja-JP", label: "Japanese", name: "Japanese" },
] as const;

export type LangId = (typeof LANGS)[number]["id"];

export type DictEntry = {
  id: string;
  term: string;
  heardAs: string;
};

export type Snippet = {
  id: string;
  cue: string;
  expansion: string;
};

export type HistoryItem = {
  id: string;
  raw: string;
  polished: string;
  style: StyleId;
  at: number;
};

export type PolishMode = "polish" | "command";

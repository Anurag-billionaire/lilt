import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DictEntry, HistoryItem, LangId, Snippet, StyleId } from "@/lib/types";

type LiltState = {
  style: StyleId;
  lang: LangId;
  dictionary: DictEntry[];
  snippets: Snippet[];
  history: HistoryItem[];
  setStyle: (style: StyleId) => void;
  setLang: (lang: LangId) => void;
  addTerm: (term: string, heardAs: string) => void;
  removeTerm: (id: string) => void;
  addSnippet: (cue: string, expansion: string) => void;
  removeSnippet: (id: string) => void;
  pushHistory: (item: Omit<HistoryItem, "id" | "at">) => void;
  removeHistory: (id: string) => void;
  clearHistory: () => void;
};

const seedDictionary: DictEntry[] = [
  {
    id: "d-priya",
    term: "Priya Natarajan",
    heardAs: "preeya natarajan, priya natarajan",
  },
  {
    id: "d-a16z",
    term: "Andreessen Horowitz",
    heardAs: "andreesen horowitz, andreessen horowitz",
  },
  {
    id: "d-gbs",
    term: "Guillain-Barré",
    heardAs: "guillain barre, guillain-barre",
  },
];

const seedSnippets: Snippet[] = [
  {
    id: "s-cal",
    cue: "send my calendar",
    expansion: "Here's my calendar — grab any open 30 minutes: https://cal.example/lilt",
  },
  {
    id: "s-sign",
    cue: "my sign off",
    expansion: "Thanks,\nAlex Rivera",
  },
];

export const useLilt = create<LiltState>()(
  persist(
    (set) => ({
      style: "email",
      lang: "en-US",
      dictionary: seedDictionary,
      snippets: seedSnippets,
      history: [],
      setStyle: (style) => set({ style }),
      setLang: (lang) => set({ lang }),
      addTerm: (term, heardAs) =>
        set((state) => ({
          dictionary: [
            { id: crypto.randomUUID(), term: term.trim(), heardAs: heardAs.trim() },
            ...state.dictionary,
          ].slice(0, 24),
        })),
      removeTerm: (id) =>
        set((state) => ({ dictionary: state.dictionary.filter((item) => item.id !== id) })),
      addSnippet: (cue, expansion) =>
        set((state) => ({
          snippets: [
            { id: crypto.randomUUID(), cue: cue.trim(), expansion: expansion.trim() },
            ...state.snippets,
          ].slice(0, 16),
        })),
      removeSnippet: (id) =>
        set((state) => ({ snippets: state.snippets.filter((item) => item.id !== id) })),
      pushHistory: (item) =>
        set((state) => ({
          history: [
            { ...item, id: crypto.randomUUID(), at: Date.now() },
            ...state.history.filter((entry) => entry.polished !== item.polished),
          ].slice(0, 30),
        })),
      removeHistory: (id) =>
        set((state) => ({ history: state.history.filter((item) => item.id !== id) })),
      clearHistory: () => set({ history: [] }),
    }),
    {
      name: "lilt",
      skipHydration: true,
      partialize: (state) => ({
        style: state.style,
        lang: state.lang,
        dictionary: state.dictionary,
        snippets: state.snippets,
        history: state.history,
      }),
    },
  ),
);

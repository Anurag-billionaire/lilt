import { useEffect, useRef, useState, type RefObject } from "react";
import {
  BookOpen,
  Check,
  Copy,
  History,
  Mic,
  PenLine,
  Plus,
  Square,
  X,
} from "lucide-react";
import { cleanLocal, reviseLocal } from "@/lib/clean";
import { cn } from "@/lib/cn";
import { polishDictation } from "@/lib/polish";
import { SAMPLES, type Sample } from "@/lib/samples";
import { useLilt } from "@/lib/store";
import { LANGS, STYLES, type PolishMode, type StyleId } from "@/lib/types";
import { useDictation } from "@/lib/use-dictation";

type Panel = "heard" | "library" | "history";

type Job = {
  source: string;
  mode: PolishMode;
  style: StyleId;
  instruction?: string;
};

const COMMANDS: { label: string; instruction: string; style?: StyleId }[] = [
  { label: "Shorter", instruction: "Make it shorter without losing the request." },
  { label: "Warmer", instruction: "Make the tone warmer and still natural." },
  { label: "More formal", instruction: "Make it more formal." },
  { label: "As a list", instruction: "Turn this into a tight bullet list.", style: "list" },
];

function ago(ts: number): string {
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function Eq({ live }: { live: boolean }) {
  return (
    <span className="hidden h-6 items-center gap-1 sm:flex" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => (
        <span
          key={i}
          className={cn("eq-bar bg-forest block h-4 w-1 rounded-full", live && "eq-live")}
        />
      ))}
    </span>
  );
}

export function Studio() {
  const style = useLilt((s) => s.style);
  const lang = useLilt((s) => s.lang);
  const dictionary = useLilt((s) => s.dictionary);
  const snippets = useLilt((s) => s.snippets);
  const history = useLilt((s) => s.history);
  const setStyle = useLilt((s) => s.setStyle);
  const setLang = useLilt((s) => s.setLang);
  const addTerm = useLilt((s) => s.addTerm);
  const removeTerm = useLilt((s) => s.removeTerm);
  const addSnippet = useLilt((s) => s.addSnippet);
  const removeSnippet = useLilt((s) => s.removeSnippet);
  const pushHistory = useLilt((s) => s.pushHistory);
  const removeHistory = useLilt((s) => s.removeHistory);

  const [phase, setPhase] = useState<"idle" | "editing">("idle");
  const [panel, setPanel] = useState<Panel>("heard");
  const [raw, setRaw] = useState("");
  const [draft, setDraft] = useState("");
  const [polishing, setPolishing] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [booted, setBooted] = useState(false);

  const rawRef = useRef("");
  const interimRef = useRef("");
  const held = useRef(false);
  const gen = useRef(0);
  const polishingRef = useRef(false);
  const pending = useRef<Job | null>(null);
  const heardRef = useRef<HTMLTextAreaElement>(null);
  const copyTimer = useRef<number | null>(null);

  rawRef.current = raw;

  const dictation = useDictation(lang, (chunk) => {
    setRaw((prev) => `${prev} ${chunk}`.replace(/\s+/g, " ").trim());
    setPhase("editing");
  });
  interimRef.current = dictation.interim;

  useEffect(() => {
    void useLilt.persist.rehydrate();
    setBooted(true);
  }, []);

  async function runPolish(job: Job) {
    const source = job.source.trim();
    if (!source) return;
    if (polishingRef.current) {
      pending.current = { ...job, source };
      return;
    }
    const ticket = gen.current;
    polishingRef.current = true;
    setPolishing(true);
    setNote(null);
    const state = useLilt.getState();
    const local =
      job.mode === "command"
        ? reviseLocal(source, job.instruction ?? "", job.style)
        : cleanLocal(source, job.style, state.dictionary, state.snippets);
    const langName = LANGS.find((item) => item.id === state.lang)?.name ?? "English";
    try {
      const res = await polishDictation({
        data: {
          raw: source.slice(0, 4000),
          style: job.style,
          lang: langName,
          mode: job.mode,
          instruction: job.instruction,
          dictionary: state.dictionary.slice(0, 24).map((item) => ({
            term: item.term.slice(0, 64),
            heardAs: item.heardAs.slice(0, 120),
          })),
          snippets:
            job.mode === "polish"
              ? state.snippets.slice(0, 16).map((item) => ({
                  cue: item.cue.slice(0, 48),
                  expansion: item.expansion.slice(0, 280),
                }))
              : [],
        },
      });
      if (ticket !== gen.current) return;
      if (res.ok) {
        setDraft(res.text);
        setNote(null);
        pushHistory({ raw: source, polished: res.text, style: job.style });
      } else {
        setDraft(local);
        setNote(null);
        if (local.trim()) pushHistory({ raw: source, polished: local, style: job.style });
      }
    } catch {
      if (ticket !== gen.current) return;
      setDraft(local);
      setNote(null);
      if (local.trim()) pushHistory({ raw: source, polished: local, style: job.style });
    } finally {
      polishingRef.current = false;
      if (ticket === gen.current) {
        setPolishing(false);
        const next = pending.current;
        pending.current = null;
        if (next) void runPolish(next);
      } else {
        setPolishing(false);
      }
    }
  }

  function finishTalking() {
    const full = `${rawRef.current} ${interimRef.current}`.replace(/\s+/g, " ").trim();
    setDraft((current) => current || full);
    setPhase("editing");
    dictation.stop();
    window.setTimeout(() => {
      const settled = [rawRef.current.trim(), full].sort((a, b) => b.length - a.length)[0] ?? "";
      if (!settled) return;
      setRaw(settled);
      const styleNow = useLilt.getState().style;
      void runPolish({ source: settled, mode: "polish", style: styleNow });
    }, 280);
  }

  function beginTalking() {
    setPhase("editing");
    setPanel("heard");
    dictation.start();
  }

  const actions = useRef({ begin: beginTalking, finish: finishTalking });
  actions.current = { begin: beginTalking, finish: finishTalking };

  useEffect(() => {
    const typingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
    };
    const down = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (typingTarget(event.target)) return;
      event.preventDefault();
      if (held.current) return;
      held.current = true;
      actions.current.begin();
    };
    const up = (event: KeyboardEvent) => {
      if (event.code !== "Space" || !held.current) return;
      held.current = false;
      actions.current.finish();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  function clearAll() {
    gen.current += 1;
    pending.current = null;
    dictation.stop();
    setRaw("");
    setDraft("");
    setNote(null);
    setPhase("idle");
    setPolishing(false);
    polishingRef.current = false;
  }

  function openSample(sample: Sample) {
    setStyle(sample.style);
    setRaw(sample.raw);
    setDraft(sample.raw);
    setPhase("editing");
    setPanel("heard");
    void runPolish({ source: sample.raw, mode: "polish", style: sample.style });
  }

  async function copyDraft() {
    const text = (phase === "editing" && !dictation.listening ? draft : draft).trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setNote("Couldn't copy from here. Select the draft and copy it.");
    }
  }

  const live = `${raw} ${dictation.interim}`.replace(/\s+/g, " ").trim();
  const documentValue = dictation.listening ? live : draft;
  const canCopy = documentValue.trim().length > 0 && !dictation.listening;
  const status = dictation.listening
    ? "Listening — release to clean up"
    : polishing
      ? "Taking out the ums…"
      : booted && !dictation.supported
        ? "Paste a thought — this browser has no dictation"
        : "Hold space, or tap the mic";

  return (
    <div className="min-h-dvh bg-linen text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-linen/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h1 className="font-serif text-2xl leading-none font-medium tracking-tight italic">Lilt</h1>
              <span className="hidden text-sm text-muted sm:inline">Speak messy. Send clean.</span>
            </div>
            <label className="sr-only" htmlFor="lang">
              Dictation language
            </label>
            <select
              id="lang"
              value={lang}
              onChange={(event) => setLang(event.target.value as typeof lang)}
              className="min-h-11 rounded-full border border-line bg-paper px-3 text-sm text-ink"
            >
              {LANGS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {STYLES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={style === item.id}
                onClick={() => setStyle(item.id)}
                className={cn(
                  "min-h-11 shrink-0 rounded-full border px-3 text-sm font-medium transition-transform duration-150 ease-out active:scale-[0.96]",
                  style === item.id
                    ? "border-forest bg-forest text-paper"
                    : "border-line bg-paper text-ink",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 pt-6 pb-36 sm:px-6 lg:grid-cols-3 lg:gap-8 lg:pt-10">
        <section className="min-w-0 lg:col-span-2">
          {phase === "idle" ? (
            <Idle onSample={openSample} onPaste={() => {
              setPhase("editing");
              setPanel("heard");
              window.setTimeout(() => heardRef.current?.focus(), 40);
            }} />
          ) : (
            <Editor
              value={documentValue}
              listening={dictation.listening}
              polishing={polishing}
              note={note}
              onChange={setDraft}
              onCommand={(command) => {
                const source = draft.trim();
                if (!source) return;
                if (command.style) setStyle(command.style);
                void runPolish({
                  source,
                  mode: "command",
                  style: command.style ?? style,
                  instruction: command.instruction,
                });
              }}
              onClear={clearAll}
            />
          )}
        </section>

        <aside className="min-w-0">
          {phase === "idle" ? (
            <HowItWorks count={dictionary.length} />
          ) : (
            <SidePanel
              panel={panel}
              setPanel={setPanel}
              raw={raw}
              setRaw={setRaw}
              heardRef={heardRef}
              polishing={polishing}
              onClean={() => {
                const source = raw.trim() || draft.trim();
                if (!source) return;
                setPhase("editing");
                void runPolish({ source, mode: "polish", style });
              }}
              dictionary={dictionary}
              snippets={snippets}
              history={history}
              addTerm={addTerm}
              removeTerm={removeTerm}
              addSnippet={addSnippet}
              removeSnippet={removeSnippet}
              removeHistory={removeHistory}
              onRestore={(item) => {
                setStyle(item.style);
                setRaw(item.raw);
                setDraft(item.polished);
                setPhase("editing");
                setNote(null);
              }}
            />
          )}
        </aside>
      </main>

      <div className="dock-pad fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3">
          <Eq live={dictation.listening} />
          <button
            type="button"
            aria-pressed={dictation.listening}
            aria-label={dictation.listening ? "Stop and clean up" : "Start dictation"}
            onClick={() => (dictation.listening ? finishTalking() : beginTalking())}
            className={cn(
              "flex size-16 shrink-0 items-center justify-center rounded-full text-paper transition-transform duration-150 ease-out active:scale-[0.96]",
              dictation.listening ? "mic-live bg-forest" : "bg-ink",
            )}
          >
            {dictation.listening ? <Square className="size-5 fill-current" /> : <Mic className="size-6" />}
          </button>
          <p className="min-w-0 flex-1 text-sm" aria-live="polite">
            <span className="block truncate">{dictation.micError ?? status}</span>
            <span className="mt-0.5 hidden truncate text-muted sm:block">
              Your voice stays in the browser. Only the words are edited.
            </span>
          </p>
          <button
            type="button"
            aria-label="Clean up"
            disabled={polishing || dictation.listening || !(raw.trim() || draft.trim())}
            onClick={() => {
              const source = raw.trim() || draft.trim();
              if (!source) return;
              void runPolish({ source, mode: "polish", style });
            }}
            className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-line bg-linen px-3 text-sm font-medium text-ink transition-transform duration-150 ease-out disabled:opacity-40 active:scale-[0.96]"
          >
            <PenLine className="size-4" />
            <span className="hidden sm:inline">Clean up</span>
          </button>
          <button
            type="button"
            aria-label={copied ? "Copied" : "Copy"}
            disabled={!canCopy}
            onClick={() => void copyDraft()}
            className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-forest px-3 text-sm font-medium text-paper transition-transform duration-150 ease-out disabled:opacity-40 active:scale-[0.96]"
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function Idle({ onSample, onPaste }: { onSample: (sample: Sample) => void; onPaste: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-serif text-4xl leading-tight font-medium tracking-tight sm:text-5xl">
          Say it messy.
        </h2>
        <p className="mt-3 max-w-xl text-base leading-normal text-muted">
          Talk the way you think — fillers, restarts, and all. Lilt hands back something you can paste
          into a message, an email, or a note.
        </p>
      </div>

      <figure className="rounded-3xl border border-line bg-paper px-5 py-5 sm:px-6">
        <figcaption className="text-xs font-medium tracking-wide text-muted uppercase">For example</figcaption>
        <p className="mt-3 text-sm leading-normal text-muted">
          “the second option — wait, no, the third one. Send it to Priya by Friday.”
        </p>
        <p className="mt-3 font-serif text-xl leading-normal text-ink sm:text-2xl">
          Let’s go with the third one. Could you send it to Priya by Friday?
        </p>
      </figure>

      <div className="grid gap-2 sm:grid-cols-3">
        {SAMPLES.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => onSample(sample)}
            className="min-h-12 scroll-mb-32 rounded-2xl border border-line bg-paper px-4 py-3 text-left transition-transform duration-150 ease-out active:scale-[0.96]"
          >
            <span className="block text-sm font-medium">{sample.label}</span>
            <span className="mt-1 block text-sm text-muted">Clean this thought</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onPaste}
        className="self-start text-sm font-medium text-forest-deep underline decoration-line underline-offset-4"
      >
        Or paste a thought of your own
      </button>
    </div>
  );
}

function HowItWorks({ count }: { count: number }) {
  const steps = [
    { title: "Talk, or paste", body: "Hold space and speak. On a phone, tap the mic. No mic? Paste the ramble." },
    { title: "Lilt edits", body: "Fillers go. “Wait, no” keeps the correction. Names in your dictionary stay spelled your way." },
    { title: "Copy it out", body: "A browser can't type into other apps. Copy the draft into wherever you were writing." },
  ];
  return (
    <div className="rounded-3xl border border-line bg-paper px-5 py-5">
      <h2 className="font-serif text-xl font-medium">How a take becomes a draft</h2>
      <ol className="mt-4 flex flex-col gap-4">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-moss font-medium text-forest-deep tabular-nums">
              {index + 1}
            </span>
            <span>
              <span className="block text-sm font-medium">{step.title}</span>
              <span className="mt-1 block text-sm leading-normal text-muted">{step.body}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-5 border-t border-line pt-4 text-sm leading-normal text-muted">
        {count} personal spellings are already in your dictionary — including Priya Natarajan and Andreessen
        Horowitz. Add your own under Library once you start a draft.
      </p>
    </div>
  );
}

function Editor({
  value,
  listening,
  polishing,
  note,
  onChange,
  onCommand,
  onClear,
}: {
  value: string;
  listening: boolean;
  polishing: boolean;
  note: string | null;
  onChange: (value: string) => void;
  onCommand: (command: (typeof COMMANDS)[number]) => void;
  onClear: () => void;
}) {
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  return (
    <div className="rounded-3xl border border-line bg-paper px-5 py-5 sm:px-8 sm:py-7">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-xl font-medium">{listening ? "Hearing you" : "Draft"}</h2>
        <span className="text-sm text-muted tabular-nums">{words === 0 ? "Empty" : `${words} words`}</span>
      </div>
      <label className="sr-only" htmlFor="draft">
        Draft
      </label>
      <textarea
        id="draft"
        className="draft mt-4 min-h-48 w-full resize-none bg-transparent font-serif text-2xl leading-normal text-ink outline-none placeholder:text-muted sm:text-3xl"
        value={value}
        readOnly={listening}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Your writing lands here."
      />
      {polishing && !listening ? (
        <p className="mt-2 text-sm text-forest-deep">Editing…</p>
      ) : null}
      {note ? <p className="mt-2 text-sm text-muted">{note}</p> : null}
      {!listening && value.trim() ? (
        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
          {COMMANDS.map((command) => (
            <button
              key={command.label}
              type="button"
              disabled={polishing}
              onClick={() => onCommand(command)}
              className="min-h-11 rounded-full border border-line bg-linen px-3 text-sm font-medium transition-transform duration-150 ease-out disabled:opacity-40 active:scale-[0.96]"
            >
              {command.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onClear}
            className="min-h-11 rounded-full px-3 text-sm text-muted underline-offset-4 hover:underline"
          >
            Clear
          </button>
        </div>
      ) : null}
    </div>
  );
}

function SidePanel(props: {
  panel: Panel;
  setPanel: (panel: Panel) => void;
  raw: string;
  setRaw: (value: string) => void;
  heardRef: RefObject<HTMLTextAreaElement | null>;
  polishing: boolean;
  onClean: () => void;
  dictionary: { id: string; term: string; heardAs: string }[];
  snippets: { id: string; cue: string; expansion: string }[];
  history: { id: string; raw: string; polished: string; style: StyleId; at: number }[];
  addTerm: (term: string, heardAs: string) => void;
  removeTerm: (id: string) => void;
  addSnippet: (cue: string, expansion: string) => void;
  removeSnippet: (id: string) => void;
  removeHistory: (id: string) => void;
  onRestore: (item: { raw: string; polished: string; style: StyleId }) => void;
}) {
  const tabs: { id: Panel; label: string; icon: typeof BookOpen }[] = [
    { id: "heard", label: "Heard", icon: Mic },
    { id: "library", label: "Library", icon: BookOpen },
    { id: "history", label: "History", icon: History },
  ];
  return (
    <div className="rounded-3xl border border-line bg-paper">
      <div className="flex border-b border-line" role="tablist" aria-label="Draft tools">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = props.panel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => props.setPanel(tab.id)}
              className={cn(
                "flex min-h-12 flex-1 items-center justify-center gap-1.5 text-sm font-medium",
                active ? "text-ink" : "text-muted",
              )}
            >
              <Icon className="size-4" />
              {tab.label}
            </button>
          );
        })}
      </div>
      <div className="px-4 py-4">
        {props.panel === "heard" ? (
          <Heard
            raw={props.raw}
            setRaw={props.setRaw}
            heardRef={props.heardRef}
            polishing={props.polishing}
            onClean={props.onClean}
          />
        ) : null}
        {props.panel === "library" ? (
          <Library
            dictionary={props.dictionary}
            snippets={props.snippets}
            addTerm={props.addTerm}
            removeTerm={props.removeTerm}
            addSnippet={props.addSnippet}
            removeSnippet={props.removeSnippet}
          />
        ) : null}
        {props.panel === "history" ? (
          <HistoryList
            history={props.history}
            onRestore={props.onRestore}
            removeHistory={props.removeHistory}
          />
        ) : null}
      </div>
    </div>
  );
}

function Heard({
  raw,
  setRaw,
  heardRef,
  polishing,
  onClean,
}: {
  raw: string;
  setRaw: (value: string) => void;
  heardRef: RefObject<HTMLTextAreaElement | null>;
  polishing: boolean;
  onClean: () => void;
}) {
  return (
    <div>
      <label htmlFor="heard" className="text-sm font-medium">
        What you said
      </label>
      <p className="mt-1 text-sm text-muted">The unedited transcript. Fix a name here, then clean it up again.</p>
      <textarea
        id="heard"
        ref={heardRef}
        value={raw}
        onChange={(event) => setRaw(event.target.value)}
        placeholder="Paste a messy thought…"
        className="mt-3 max-h-48 min-h-28 w-full resize-none rounded-2xl border border-line bg-linen px-3 py-3 text-sm leading-normal text-ink outline-none"
      />
      <button
        type="button"
        disabled={polishing || !raw.trim()}
        onClick={onClean}
        className="mt-3 min-h-11 rounded-full bg-ink px-4 text-sm font-medium text-paper transition-transform duration-150 ease-out disabled:opacity-40 active:scale-[0.96]"
      >
        Clean up this take
      </button>
    </div>
  );
}

function Library({
  dictionary,
  snippets,
  addTerm,
  removeTerm,
  addSnippet,
  removeSnippet,
}: {
  dictionary: { id: string; term: string; heardAs: string }[];
  snippets: { id: string; cue: string; expansion: string }[];
  addTerm: (term: string, heardAs: string) => void;
  removeTerm: (id: string) => void;
  addSnippet: (cue: string, expansion: string) => void;
  removeSnippet: (id: string) => void;
}) {
  const [term, setTerm] = useState("");
  const [heardAs, setHeardAs] = useState("");
  const [cue, setCue] = useState("");
  const [expansion, setExpansion] = useState("");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="text-sm font-medium">Dictionary</h3>
        <p className="mt-1 text-sm text-muted">Spellings Lilt should keep when it hears these names.</p>
        <ul className="mt-3 flex flex-col gap-2">
          {dictionary.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-2 rounded-2xl bg-linen px-3 py-2">
              <span className="min-w-0">
                <span className="block text-sm font-medium">{item.term}</span>
                {item.heardAs ? (
                  <span className="mt-0.5 block text-xs text-muted">Heard as {item.heardAs}</span>
                ) : null}
              </span>
              <button
                type="button"
                aria-label={`Remove ${item.term}`}
                onClick={() => removeTerm(item.id)}
                className="flex size-11 shrink-0 items-center justify-center text-muted"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!term.trim()) return;
            addTerm(term, heardAs);
            setTerm("");
            setHeardAs("");
          }}
        >
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Name or term"
            maxLength={64}
            className="min-h-11 rounded-xl border border-line bg-linen px-3 text-sm"
          />
          <input
            value={heardAs}
            onChange={(event) => setHeardAs(event.target.value)}
            placeholder="Often heard as, comma separated"
            maxLength={120}
            className="min-h-11 rounded-xl border border-line bg-linen px-3 text-sm"
          />
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-line px-4 text-sm font-medium"
          >
            <Plus className="size-4" />
            Add spelling
          </button>
        </form>
      </div>

      <div>
        <h3 className="text-sm font-medium">Snippets</h3>
        <p className="mt-1 text-sm text-muted">Say the cue, get the whole block.</p>
        <ul className="mt-3 flex flex-col gap-2">
          {snippets.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-2 rounded-2xl bg-linen px-3 py-2">
              <span className="min-w-0">
                <span className="block text-sm font-medium">“{item.cue}”</span>
                <span className="mt-0.5 block text-xs leading-normal text-muted">{item.expansion}</span>
              </span>
              <button
                type="button"
                aria-label={`Remove snippet ${item.cue}`}
                onClick={() => removeSnippet(item.id)}
                className="flex size-11 shrink-0 items-center justify-center text-muted"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!cue.trim() || !expansion.trim()) return;
            addSnippet(cue, expansion);
            setCue("");
            setExpansion("");
          }}
        >
          <input
            value={cue}
            onChange={(event) => setCue(event.target.value)}
            placeholder="Cue, like “send my calendar”"
            maxLength={48}
            className="min-h-11 rounded-xl border border-line bg-linen px-3 text-sm"
          />
          <textarea
            value={expansion}
            onChange={(event) => setExpansion(event.target.value)}
            placeholder="Text to insert"
            maxLength={280}
            className="min-h-20 rounded-xl border border-line bg-linen px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-line px-4 text-sm font-medium"
          >
            <Plus className="size-4" />
            Add snippet
          </button>
        </form>
      </div>
    </div>
  );
}

function HistoryList({
  history,
  onRestore,
  removeHistory,
}: {
  history: { id: string; raw: string; polished: string; style: StyleId; at: number }[];
  onRestore: (item: { raw: string; polished: string; style: StyleId }) => void;
  removeHistory: (id: string) => void;
}) {
  if (history.length === 0) {
    return <p className="text-sm text-muted">Cleaned drafts show up here, on this device.</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {history.map((item) => (
        <li key={item.id} className="flex items-stretch gap-1">
          <button
            type="button"
            onClick={() => onRestore(item)}
            className="min-h-12 min-w-0 flex-1 rounded-2xl bg-linen px-3 py-2 text-left"
          >
            <span className="block truncate text-sm font-medium">{item.polished.replace(/\s+/g, " ")}</span>
            <span className="mt-0.5 block text-xs text-muted tabular-nums">
              {item.style} · {ago(item.at)}
            </span>
          </button>
          <button
            type="button"
            aria-label="Remove from history"
            onClick={() => removeHistory(item.id)}
            className="flex w-11 shrink-0 items-center justify-center text-muted"
          >
            <X className="size-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}

import { r as __toESM } from "../_runtime.mjs";
import { f as require_jsx_runtime, p as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as PenLine, c as Copy, i as Plus, l as Check, o as Mic, r as Square, s as History, t as X, u as BookOpen } from "../_libs/lucide-react.mjs";
import { a as object, n as array, o as string, t as _enum } from "../_libs/zod.mjs";
import { t as clsx } from "../_libs/clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { n as TSS_SERVER_FUNCTION, r as getServerFnById, t as createServerFn } from "./ssr.mjs";
import { n as create, t as persist } from "../_libs/zustand.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-yj9r2ofJ.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var FILLER = /\b(?:um+|uh+|erm+|ah+|hmm+|you know|sort of|kind of|basically)\b[,.]?\s*/gi;
var LEAD = /^(?:hey|hi|hello|yo|okay|ok|so|well|anyway|alright)[,!]?\s+/i;
function escapeRe(value) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function collapseSpace(value) {
	return value.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ").replace(/\s+([,.!?])/g, "$1").trim();
}
function stripLead(input) {
	let s = input;
	for (let i = 0; i < 4; i++) {
		const next = s.replace(LEAD, "");
		if (next === s) break;
		s = next;
	}
	return s;
}
function applyDictionary(input, dictionary) {
	let s = input;
	const ranked = dictionary.flatMap((entry) => entry.heardAs.split(",").map((alias) => alias.trim()).filter((alias) => alias.length > 2).map((alias) => ({
		alias,
		term: entry.term
	}))).sort((a, b) => b.alias.length - a.alias.length);
	for (const { alias, term } of ranked) s = s.replace(new RegExp(`\\b${escapeRe(alias)}\\b`, "gi"), term);
	return s;
}
function applySnippets(input, snippets) {
	let s = input;
	const ranked = [...snippets].filter((item) => item.cue.trim() && item.expansion.trim()).sort((a, b) => b.cue.length - a.cue.length);
	for (const item of ranked) s = s.replace(new RegExp(`(?:(?:please|can you|could you)\\s+)?\\b${escapeRe(item.cue.trim())}\\b`, "gi"), item.expansion.trim());
	return s;
}
/** "the second option wait no the third" → keep "the third", drop the phrase it replaces. */
function applyWaitNo(input) {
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
		if ([
			"the",
			"a",
			"an",
			"my",
			"our",
			"that",
			"this",
			"those"
		].includes(first)) {
			for (let w = words.length - 1; w >= 0; w--) if (words[w].toLowerCase() === first) {
				cut = w;
				break;
			}
		} else if (words.length > 3) cut = words.length - 3;
		else cut = 0;
		s = collapseSpace(`${words.slice(0, cut).join(" ")} ${after}`);
	}
	return s;
}
function headNoun(phrase) {
	const skip = /* @__PURE__ */ new Set([
		"the",
		"a",
		"an",
		"my",
		"our",
		"that",
		"this",
		"those",
		"these"
	]);
	return phrase.split(/\s+/).map((word) => word.toLowerCase()).filter((word) => word && !skip.has(word))[0] ?? "";
}
function applyScratch(input) {
	const dropped = [];
	return {
		text: collapseSpace(input.replace(/\bscratch that\s+(.+?)\s+actually\s+/gi, (_, phrase) => {
			const noun = headNoun(phrase);
			if (noun.length > 2) dropped.push(noun);
			return "";
		}).replace(/\bscratch that\b[:,]?\s*/gi, "")),
		dropped
	};
}
function sentenceCase(input, thanks) {
	const chunks = input.split(/(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean).map((part) => {
		let t = part.charAt(0).toUpperCase() + part.slice(1);
		const question = /^(Can|Could|Would|Do|Did|Are|Is|Will)\b/.test(t) || /,\s+(can|could|would) you\b/i.test(t);
		if (!/[.!?]$/.test(t)) t += question ? "?" : ".";
		else if (question && t.endsWith(".")) t = `${t.slice(0, -1)}?`;
		return t;
	});
	if (thanks) chunks.push("Thanks.");
	return chunks.join(" ");
}
function toProse(input) {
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
function titleItem(value) {
	const t = value.replace(/[.]+$/g, "").trim();
	if (!t) return "";
	return t.charAt(0).toUpperCase() + t.slice(1);
}
function toList(input, dropped) {
	let body = input.replace(/\s+/g, " ").trim();
	body = body.replace(/^(?:shopping list)[:,]?\s+/i, "");
	const parts = body.split(/\s*,\s*|\s+\band\b\s+/i).map((part) => part.replace(/^[-•]\s*/, "").replace(/^(?:and|then)\s+/i, "").replace(/^the\s+(?=\S+$)/i, "").trim()).filter((part) => part.length > 1).filter((part) => !dropped.some((noun) => new RegExp(`\\b${escapeRe(noun)}\\b`, "i").test(part)));
	const seen = /* @__PURE__ */ new Set();
	const unique = parts.filter((part) => {
		const key = part.toLowerCase();
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
	if (unique.length < 2) return toProse(input);
	return unique.map((part) => `- ${titleItem(part)}`).join("\n");
}
function prepare(raw, dictionary, snippets) {
	let s = raw.replace(/\s+/g, " ").trim();
	s = applySnippets(s, snippets);
	s = applyDictionary(s, dictionary);
	s = s.replace(FILLER, " ");
	s = s.replace(/\b(\w+)(?:\s+\1\b)+/gi, "$1");
	s = stripLead(s);
	s = applyWaitNo(s);
	const scratch = applyScratch(s);
	return {
		text: collapseSpace(scratch.text),
		dropped: scratch.dropped
	};
}
/** On-device edit used when the fuller pass is unavailable. */
function cleanLocal(raw, style, dictionary, snippets) {
	const { text, dropped } = prepare(raw, dictionary, snippets);
	if (!text) return "";
	if (style === "list") return toList(text, dropped);
	return toProse(text);
}
/** Lightweight command-mode edits that don't need the model. */
function reviseLocal(text, instruction, style) {
	const lower = instruction.toLowerCase();
	const source = text.trim();
	if (!source) return "";
	if (style === "list" || lower.includes("list")) {
		const sentences = source.match(/[^.!?]+[.!?]+/g)?.map((part) => part.trim()).filter((part) => !/^thanks\b/i.test(part)) ?? [];
		if (!source.includes(",") && sentences.length >= 2) return sentences.map((part) => `- ${part.replace(/[.!?]+$/g, "")}`).join("\n");
		if (sentences.length >= 2 && source.split(",").length <= 3) return sentences.map((part) => `- ${part.replace(/[.!?]+$/g, "")}`).join("\n");
		return toList(source, []);
	}
	if (lower.includes("shorter")) return (source.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) ?? [source]).filter((s) => !/^thanks[.!]?$/i.test(s)).slice(0, 2).join(" ");
	if (lower.includes("formal")) return source.replace(/\bcan't\b/gi, "cannot").replace(/\bwon't\b/gi, "will not").replace(/\bdon't\b/gi, "do not").replace(/\bI'm\b/g, "I am").replace(/\bit's\b/gi, "it is").replace(/\bthat's\b/gi, "that is").replace(/\bcan you\b/gi, "Could you please");
	if (lower.includes("warmer")) {
		if (/\bthanks\b/i.test(source)) return source.replace(/\bThanks\b(?!\s+so much)/, "Thanks so much");
		return `${source.replace(/[.]+$/g, "").trim()}. Thanks so much.`;
	}
	return source;
}
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var Input = object({
	raw: string().trim().min(1).max(4e3),
	style: _enum([
		"message",
		"email",
		"note",
		"formal",
		"list"
	]),
	lang: string().trim().min(1).max(40),
	mode: _enum(["polish", "command"]),
	instruction: string().trim().max(200).optional(),
	dictionary: array(object({
		term: string().trim().min(1).max(64),
		heardAs: string().trim().max(120).optional().default("")
	})).max(24),
	snippets: array(object({
		cue: string().trim().min(1).max(48),
		expansion: string().trim().min(1).max(280)
	})).max(16)
});
var polishDictation = createServerFn({ method: "POST" }).validator((input) => Input.parse(input)).handler(createSsrRpc("7cc01702d6a64e75c2816e1ed972976154c8766d2ced487f9d0831e47abf98c7"));
var SAMPLES = [
	{
		id: "email",
		label: "Follow-up",
		style: "email",
		raw: "hey uh so I wanted to follow up on the proposal we talked about last week um I think we should go with the the second option wait no actually the third one with the phased rollout and can you send it to Priya Natarajan at Andreessen Horowitz by Friday thanks",
		preview: "I wanted to follow up on the proposal we talked about last week. I think we should go with the third one, with the phased rollout. Can you send it to Priya Natarajan at Andreessen Horowitz by Friday?"
	},
	{
		id: "late",
		label: "Running late",
		style: "message",
		raw: "yo uh running like ten minutes late traffic is insane um if you're already there can you grab me an oat latte thanks",
		preview: "Running ten minutes late. Traffic is insane. If you're already there, can you grab me an oat latte?"
	},
	{
		id: "list",
		label: "Shopping list",
		style: "list",
		raw: "okay shopping list um milk, eggs, sourdough the good one from the bakery, olive oil, and uh those chili crisps we liked, scratch that the sourdough actually the rye",
		preview: "Milk, eggs, olive oil, those chili crisps, and rye."
	}
];
var seedDictionary = [
	{
		id: "d-priya",
		term: "Priya Natarajan",
		heardAs: "preeya natarajan, priya natarajan"
	},
	{
		id: "d-a16z",
		term: "Andreessen Horowitz",
		heardAs: "andreesen horowitz, andreessen horowitz"
	},
	{
		id: "d-gbs",
		term: "Guillain-Barré",
		heardAs: "guillain barre, guillain-barre"
	}
];
var seedSnippets = [{
	id: "s-cal",
	cue: "send my calendar",
	expansion: "Here's my calendar — grab any open 30 minutes: https://cal.example/lilt"
}, {
	id: "s-sign",
	cue: "my sign off",
	expansion: "Thanks,\nAlex Rivera"
}];
var useLilt = create()(persist((set) => ({
	style: "email",
	lang: "en-US",
	dictionary: seedDictionary,
	snippets: seedSnippets,
	history: [],
	setStyle: (style) => set({ style }),
	setLang: (lang) => set({ lang }),
	addTerm: (term, heardAs) => set((state) => ({ dictionary: [{
		id: crypto.randomUUID(),
		term: term.trim(),
		heardAs: heardAs.trim()
	}, ...state.dictionary].slice(0, 24) })),
	removeTerm: (id) => set((state) => ({ dictionary: state.dictionary.filter((item) => item.id !== id) })),
	addSnippet: (cue, expansion) => set((state) => ({ snippets: [{
		id: crypto.randomUUID(),
		cue: cue.trim(),
		expansion: expansion.trim()
	}, ...state.snippets].slice(0, 16) })),
	removeSnippet: (id) => set((state) => ({ snippets: state.snippets.filter((item) => item.id !== id) })),
	pushHistory: (item) => set((state) => ({ history: [{
		...item,
		id: crypto.randomUUID(),
		at: Date.now()
	}, ...state.history.filter((entry) => entry.polished !== item.polished)].slice(0, 30) })),
	removeHistory: (id) => set((state) => ({ history: state.history.filter((item) => item.id !== id) })),
	clearHistory: () => set({ history: [] })
}), {
	name: "lilt",
	skipHydration: true,
	partialize: (state) => ({
		style: state.style,
		lang: state.lang,
		dictionary: state.dictionary,
		snippets: state.snippets,
		history: state.history
	})
}));
var STYLES = [
	{
		id: "message",
		label: "Message"
	},
	{
		id: "email",
		label: "Email"
	},
	{
		id: "note",
		label: "Note"
	},
	{
		id: "formal",
		label: "Formal"
	},
	{
		id: "list",
		label: "List"
	}
];
var LANGS = [
	{
		id: "en-US",
		label: "English",
		name: "English"
	},
	{
		id: "en-GB",
		label: "English (UK)",
		name: "British English"
	},
	{
		id: "es-ES",
		label: "Spanish",
		name: "Spanish"
	},
	{
		id: "fr-FR",
		label: "French",
		name: "French"
	},
	{
		id: "de-DE",
		label: "German",
		name: "German"
	},
	{
		id: "pt-BR",
		label: "Portuguese",
		name: "Portuguese"
	},
	{
		id: "hi-IN",
		label: "Hindi",
		name: "Hindi"
	},
	{
		id: "ja-JP",
		label: "Japanese",
		name: "Japanese"
	}
];
function getCtor() {
	if (typeof window === "undefined") return null;
	const w = window;
	return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
function useDictation(lang, onFinal) {
	const [supported, setSupported] = (0, import_react.useState)(true);
	const [listening, setListening] = (0, import_react.useState)(false);
	const [interim, setInterim] = (0, import_react.useState)("");
	const [micError, setMicError] = (0, import_react.useState)(null);
	const recRef = (0, import_react.useRef)(null);
	const wantRef = (0, import_react.useRef)(false);
	const onFinalRef = (0, import_react.useRef)(onFinal);
	onFinalRef.current = onFinal;
	(0, import_react.useEffect)(() => {
		setSupported(getCtor() !== null);
	}, []);
	const stop = (0, import_react.useCallback)(() => {
		wantRef.current = false;
		setInterim("");
		const rec = recRef.current;
		if (!rec) {
			setListening(false);
			return;
		}
		try {
			rec.stop();
		} catch {
			setListening(false);
		}
	}, []);
	const start = (0, import_react.useCallback)(() => {
		const Ctor = getCtor();
		if (!Ctor) {
			setSupported(false);
			setMicError("This browser can't use the microphone for dictation. Paste a thought instead.");
			return;
		}
		setMicError(null);
		if (!recRef.current) {
			const rec = new Ctor();
			rec.continuous = true;
			rec.interimResults = true;
			rec.onresult = (event) => {
				let pending = "";
				for (let i = event.resultIndex; i < event.results.length; i++) {
					const piece = event.results[i]?.[0]?.transcript ?? "";
					if (event.results[i]?.isFinal) onFinalRef.current(piece);
					else pending += piece;
				}
				setInterim(pending);
			};
			rec.onerror = (event) => {
				if (event.error === "not-allowed" || event.error === "service-not-allowed") {
					wantRef.current = false;
					setListening(false);
					setMicError("Microphone permission is blocked. Paste a thought, or allow the mic and try again.");
				} else if (event.error === "audio-capture") {
					wantRef.current = false;
					setListening(false);
					setMicError("No microphone was found. Paste a thought instead.");
				}
			};
			rec.onend = () => {
				if (wantRef.current) try {
					rec.start();
					return;
				} catch {}
				setListening(false);
				setInterim("");
			};
			recRef.current = rec;
		}
		const rec = recRef.current;
		rec.lang = lang;
		wantRef.current = true;
		setListening(true);
		try {
			rec.start();
		} catch {}
	}, [lang]);
	return {
		supported,
		listening,
		interim,
		micError,
		start,
		stop,
		toggle: (0, import_react.useCallback)(() => {
			if (wantRef.current) stop();
			else start();
		}, [start, stop])
	};
}
var COMMANDS = [
	{
		label: "Shorter",
		instruction: "Make it shorter without losing the request."
	},
	{
		label: "Warmer",
		instruction: "Make the tone warmer and still natural."
	},
	{
		label: "More formal",
		instruction: "Make it more formal."
	},
	{
		label: "As a list",
		instruction: "Turn this into a tight bullet list.",
		style: "list"
	}
];
function ago(ts) {
	const mins = Math.round((Date.now() - ts) / 6e4);
	if (mins < 1) return "just now";
	if (mins < 60) return `${mins}m ago`;
	const hours = Math.round(mins / 60);
	if (hours < 24) return `${hours}h ago`;
	return `${Math.round(hours / 24)}d ago`;
}
function Eq({ live }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "hidden h-6 items-center gap-1 sm:flex",
		"aria-hidden": "true",
		children: Array.from({ length: 7 }, (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("eq-bar bg-forest block h-4 w-1 rounded-full", live && "eq-live") }, i))
	});
}
function Studio() {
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
	const [phase, setPhase] = (0, import_react.useState)("idle");
	const [panel, setPanel] = (0, import_react.useState)("heard");
	const [raw, setRaw] = (0, import_react.useState)("");
	const [draft, setDraft] = (0, import_react.useState)("");
	const [polishing, setPolishing] = (0, import_react.useState)(false);
	const [note, setNote] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [booted, setBooted] = (0, import_react.useState)(false);
	const rawRef = (0, import_react.useRef)("");
	const interimRef = (0, import_react.useRef)("");
	const held = (0, import_react.useRef)(false);
	const gen = (0, import_react.useRef)(0);
	const polishingRef = (0, import_react.useRef)(false);
	const pending = (0, import_react.useRef)(null);
	const heardRef = (0, import_react.useRef)(null);
	const copyTimer = (0, import_react.useRef)(null);
	rawRef.current = raw;
	const dictation = useDictation(lang, (chunk) => {
		setRaw((prev) => `${prev} ${chunk}`.replace(/\s+/g, " ").trim());
		setPhase("editing");
	});
	interimRef.current = dictation.interim;
	(0, import_react.useEffect)(() => {
		useLilt.persist.rehydrate();
		setBooted(true);
	}, []);
	async function runPolish(job) {
		const source = job.source.trim();
		if (!source) return;
		if (polishingRef.current) {
			pending.current = {
				...job,
				source
			};
			return;
		}
		const ticket = gen.current;
		polishingRef.current = true;
		setPolishing(true);
		setNote(null);
		const state = useLilt.getState();
		const local = job.mode === "command" ? reviseLocal(source, job.instruction ?? "", job.style) : cleanLocal(source, job.style, state.dictionary, state.snippets);
		const langName = LANGS.find((item) => item.id === state.lang)?.name ?? "English";
		try {
			const res = await polishDictation({ data: {
				raw: source.slice(0, 4e3),
				style: job.style,
				lang: langName,
				mode: job.mode,
				instruction: job.instruction,
				dictionary: state.dictionary.slice(0, 24).map((item) => ({
					term: item.term.slice(0, 64),
					heardAs: item.heardAs.slice(0, 120)
				})),
				snippets: job.mode === "polish" ? state.snippets.slice(0, 16).map((item) => ({
					cue: item.cue.slice(0, 48),
					expansion: item.expansion.slice(0, 280)
				})) : []
			} });
			if (ticket !== gen.current) return;
			if (res.ok) {
				setDraft(res.text);
				setNote(null);
				pushHistory({
					raw: source,
					polished: res.text,
					style: job.style
				});
			} else {
				setDraft(local);
				setNote(null);
				if (local.trim()) pushHistory({
					raw: source,
					polished: local,
					style: job.style
				});
			}
		} catch {
			if (ticket !== gen.current) return;
			setDraft(local);
			setNote(null);
			if (local.trim()) pushHistory({
				raw: source,
				polished: local,
				style: job.style
			});
		} finally {
			polishingRef.current = false;
			if (ticket === gen.current) {
				setPolishing(false);
				const next = pending.current;
				pending.current = null;
				if (next) runPolish(next);
			} else setPolishing(false);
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
			runPolish({
				source: settled,
				mode: "polish",
				style: useLilt.getState().style
			});
		}, 280);
	}
	function beginTalking() {
		setPhase("editing");
		setPanel("heard");
		dictation.start();
	}
	const actions = (0, import_react.useRef)({
		begin: beginTalking,
		finish: finishTalking
	});
	actions.current = {
		begin: beginTalking,
		finish: finishTalking
	};
	(0, import_react.useEffect)(() => {
		const typingTarget = (target) => {
			if (!(target instanceof HTMLElement)) return false;
			const tag = target.tagName;
			return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
		};
		const down = (event) => {
			if (event.code !== "Space" || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
			if (typingTarget(event.target)) return;
			event.preventDefault();
			if (held.current) return;
			held.current = true;
			actions.current.begin();
		};
		const up = (event) => {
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
	function openSample(sample) {
		setStyle(sample.style);
		setRaw(sample.raw);
		setDraft(sample.raw);
		setPhase("editing");
		setPanel("heard");
		runPolish({
			source: sample.raw,
			mode: "polish",
			style: sample.style
		});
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
	const status = dictation.listening ? "Listening — release to clean up" : polishing ? "Taking out the ums…" : booted && !dictation.supported ? "Paste a thought — this browser has no dictation" : "Hold space, or tap the mic";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-dvh bg-linen text-ink",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "sticky top-0 z-20 border-b border-line bg-linen/90 backdrop-blur-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "font-serif text-2xl leading-none font-medium tracking-tight italic",
									children: "Lilt"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden text-sm text-muted sm:inline",
									children: "Speak messy. Send clean."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "sr-only",
								htmlFor: "lang",
								children: "Dictation language"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								id: "lang",
								value: lang,
								onChange: (event) => setLang(event.target.value),
								className: "min-h-11 rounded-full border border-line bg-paper px-3 text-sm text-ink",
								children: LANGS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: item.id,
									children: item.label
								}, item.id))
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex gap-2 overflow-x-auto pb-1",
						children: STYLES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": style === item.id,
							onClick: () => setStyle(item.id),
							className: cn("min-h-11 shrink-0 rounded-full border px-3 text-sm font-medium transition-transform duration-150 ease-out active:scale-[0.96]", style === item.id ? "border-forest bg-forest text-paper" : "border-line bg-paper text-ink"),
							children: item.label
						}, item.id))
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "mx-auto grid w-full max-w-6xl gap-6 px-4 pt-6 pb-36 sm:px-6 lg:grid-cols-3 lg:gap-8 lg:pt-10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					className: "min-w-0 lg:col-span-2",
					children: phase === "idle" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Idle, {
						onSample: openSample,
						onPaste: () => {
							setPhase("editing");
							setPanel("heard");
							window.setTimeout(() => heardRef.current?.focus(), 40);
						}
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Editor, {
						value: documentValue,
						listening: dictation.listening,
						polishing,
						note,
						onChange: setDraft,
						onCommand: (command) => {
							const source = draft.trim();
							if (!source) return;
							if (command.style) setStyle(command.style);
							runPolish({
								source,
								mode: "command",
								style: command.style ?? style,
								instruction: command.instruction
							});
						},
						onClear: clearAll
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
					className: "min-w-0",
					children: phase === "idle" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HowItWorks, { count: dictionary.length }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SidePanel, {
						panel,
						setPanel,
						raw,
						setRaw,
						heardRef,
						polishing,
						onClean: () => {
							const source = raw.trim() || draft.trim();
							if (!source) return;
							setPhase("editing");
							runPolish({
								source,
								mode: "polish",
								style
							});
						},
						dictionary,
						snippets,
						history,
						addTerm,
						removeTerm,
						addSnippet,
						removeSnippet,
						removeHistory,
						onRestore: (item) => {
							setStyle(item.style);
							setRaw(item.raw);
							setDraft(item.polished);
							setPhase("editing");
							setNote(null);
						}
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "dock-pad fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eq, { live: dictation.listening }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": dictation.listening,
							"aria-label": dictation.listening ? "Stop and clean up" : "Start dictation",
							onClick: () => dictation.listening ? finishTalking() : beginTalking(),
							className: cn("flex size-16 shrink-0 items-center justify-center rounded-full text-paper transition-transform duration-150 ease-out active:scale-[0.96]", dictation.listening ? "mic-live bg-forest" : "bg-ink"),
							children: dictation.listening ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "size-5 fill-current" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, { className: "size-6" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "min-w-0 flex-1 text-sm",
							"aria-live": "polite",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block truncate",
								children: dictation.micError ?? status
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-0.5 hidden truncate text-muted sm:block",
								children: "Your voice stays in the browser. Only the words are edited."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-label": "Clean up",
							disabled: polishing || dictation.listening || !(raw.trim() || draft.trim()),
							onClick: () => {
								const source = raw.trim() || draft.trim();
								if (!source) return;
								runPolish({
									source,
									mode: "polish",
									style
								});
							},
							className: "flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-line bg-linen px-3 text-sm font-medium text-ink transition-transform duration-150 ease-out disabled:opacity-40 active:scale-[0.96]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden sm:inline",
								children: "Clean up"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-label": copied ? "Copied" : "Copy",
							disabled: !canCopy,
							onClick: () => void copyDraft(),
							className: "flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-forest px-3 text-sm font-medium text-paper transition-transform duration-150 ease-out disabled:opacity-40 active:scale-[0.96]",
							children: [copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden sm:inline",
								children: copied ? "Copied" : "Copy"
							})]
						})
					]
				})
			})
		]
	});
}
function Idle({ onSample, onPaste }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-4xl leading-tight font-medium tracking-tight sm:text-5xl",
				children: "Say it messy."
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 max-w-xl text-base leading-normal text-muted",
				children: "Talk the way you think — fillers, restarts, and all. Lilt hands back something you can paste into a message, an email, or a note."
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", {
				className: "rounded-3xl border border-line bg-paper px-5 py-5 sm:px-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("figcaption", {
						className: "text-xs font-medium tracking-wide text-muted uppercase",
						children: "For example"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm leading-normal text-muted",
						children: "“the second option — wait, no, the third one. Send it to Priya by Friday.”"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 font-serif text-xl leading-normal text-ink sm:text-2xl",
						children: "Let’s go with the third one. Could you send it to Priya by Friday?"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid gap-2 sm:grid-cols-3",
				children: SAMPLES.map((sample) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onSample(sample),
					className: "min-h-12 scroll-mb-32 rounded-2xl border border-line bg-paper px-4 py-3 text-left transition-transform duration-150 ease-out active:scale-[0.96]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block text-sm font-medium",
						children: sample.label
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mt-1 block text-sm text-muted",
						children: "Clean this thought"
					})]
				}, sample.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onPaste,
				className: "self-start text-sm font-medium text-forest-deep underline decoration-line underline-offset-4",
				children: "Or paste a thought of your own"
			})
		]
	});
}
function HowItWorks({ count }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-3xl border border-line bg-paper px-5 py-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "font-serif text-xl font-medium",
				children: "How a take becomes a draft"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
				className: "mt-4 flex flex-col gap-4",
				children: [
					{
						title: "Talk, or paste",
						body: "Hold space and speak. On a phone, tap the mic. No mic? Paste the ramble."
					},
					{
						title: "Lilt edits",
						body: "Fillers go. “Wait, no” keeps the correction. Names in your dictionary stay spelled your way."
					},
					{
						title: "Copy it out",
						body: "A browser can't type into other apps. Copy the draft into wherever you were writing."
					}
				].map((step, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "flex size-7 shrink-0 items-center justify-center rounded-full bg-moss font-medium text-forest-deep tabular-nums",
						children: index + 1
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block text-sm font-medium",
						children: step.title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mt-1 block text-sm leading-normal text-muted",
						children: step.body
					})] })]
				}, step.title))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-5 border-t border-line pt-4 text-sm leading-normal text-muted",
				children: [count, " personal spellings are already in your dictionary — including Priya Natarajan and Andreessen Horowitz. Add your own under Library once you start a draft."]
			})
		]
	});
}
function Editor({ value, listening, polishing, note, onChange, onCommand, onClear }) {
	const words = value.trim() ? value.trim().split(/\s+/).length : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-3xl border border-line bg-paper px-5 py-5 sm:px-8 sm:py-7",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-baseline justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-serif text-xl font-medium",
					children: listening ? "Hearing you" : "Draft"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm text-muted tabular-nums",
					children: words === 0 ? "Empty" : `${words} words`
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				className: "sr-only",
				htmlFor: "draft",
				children: "Draft"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
				id: "draft",
				className: "draft mt-4 min-h-48 w-full resize-none bg-transparent font-serif text-2xl leading-normal text-ink outline-none placeholder:text-muted sm:text-3xl",
				value,
				readOnly: listening,
				onChange: (event) => onChange(event.target.value),
				placeholder: "Your writing lands here."
			}),
			polishing && !listening ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-forest-deep",
				children: "Editing…"
			}) : null,
			note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted",
				children: note
			}) : null,
			!listening && value.trim() ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 flex flex-wrap gap-2 border-t border-line pt-4",
				children: [COMMANDS.map((command) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: polishing,
					onClick: () => onCommand(command),
					className: "min-h-11 rounded-full border border-line bg-linen px-3 text-sm font-medium transition-transform duration-150 ease-out disabled:opacity-40 active:scale-[0.96]",
					children: command.label
				}, command.label)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClear,
					className: "min-h-11 rounded-full px-3 text-sm text-muted underline-offset-4 hover:underline",
					children: "Clear"
				})]
			}) : null
		]
	});
}
function SidePanel(props) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-3xl border border-line bg-paper",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex border-b border-line",
			role: "tablist",
			"aria-label": "Draft tools",
			children: [
				{
					id: "heard",
					label: "Heard",
					icon: Mic
				},
				{
					id: "library",
					label: "Library",
					icon: BookOpen
				},
				{
					id: "history",
					label: "History",
					icon: History
				}
			].map((tab) => {
				const Icon = tab.icon;
				const active = props.panel === tab.id;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					role: "tab",
					"aria-selected": active,
					onClick: () => props.setPanel(tab.id),
					className: cn("flex min-h-12 flex-1 items-center justify-center gap-1.5 text-sm font-medium", active ? "text-ink" : "text-muted"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4" }), tab.label]
				}, tab.id);
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "px-4 py-4",
			children: [
				props.panel === "heard" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heard, {
					raw: props.raw,
					setRaw: props.setRaw,
					heardRef: props.heardRef,
					polishing: props.polishing,
					onClean: props.onClean
				}) : null,
				props.panel === "library" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Library, {
					dictionary: props.dictionary,
					snippets: props.snippets,
					addTerm: props.addTerm,
					removeTerm: props.removeTerm,
					addSnippet: props.addSnippet,
					removeSnippet: props.removeSnippet
				}) : null,
				props.panel === "history" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HistoryList, {
					history: props.history,
					onRestore: props.onRestore,
					removeHistory: props.removeHistory
				}) : null
			]
		})]
	});
}
function Heard({ raw, setRaw, heardRef, polishing, onClean }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			htmlFor: "heard",
			className: "text-sm font-medium",
			children: "What you said"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 text-sm text-muted",
			children: "The unedited transcript. Fix a name here, then clean it up again."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
			id: "heard",
			ref: heardRef,
			value: raw,
			onChange: (event) => setRaw(event.target.value),
			placeholder: "Paste a messy thought…",
			className: "mt-3 max-h-48 min-h-28 w-full resize-none rounded-2xl border border-line bg-linen px-3 py-3 text-sm leading-normal text-ink outline-none"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			disabled: polishing || !raw.trim(),
			onClick: onClean,
			className: "mt-3 min-h-11 rounded-full bg-ink px-4 text-sm font-medium text-paper transition-transform duration-150 ease-out disabled:opacity-40 active:scale-[0.96]",
			children: "Clean up this take"
		})
	] });
}
function Library({ dictionary, snippets, addTerm, removeTerm, addSnippet, removeSnippet }) {
	const [term, setTerm] = (0, import_react.useState)("");
	const [heardAs, setHeardAs] = (0, import_react.useState)("");
	const [cue, setCue] = (0, import_react.useState)("");
	const [expansion, setExpansion] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "text-sm font-medium",
				children: "Dictionary"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: "Spellings Lilt should keep when it hears these names."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-3 flex flex-col gap-2",
				children: dictionary.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-start justify-between gap-2 rounded-2xl bg-linen px-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "block text-sm font-medium",
							children: item.term
						}), item.heardAs ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "mt-0.5 block text-xs text-muted",
							children: ["Heard as ", item.heardAs]
						}) : null]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": `Remove ${item.term}`,
						onClick: () => removeTerm(item.id),
						className: "flex size-11 shrink-0 items-center justify-center text-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
					})]
				}, item.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-3 flex flex-col gap-2",
				onSubmit: (event) => {
					event.preventDefault();
					if (!term.trim()) return;
					addTerm(term, heardAs);
					setTerm("");
					setHeardAs("");
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: term,
						onChange: (event) => setTerm(event.target.value),
						placeholder: "Name or term",
						maxLength: 64,
						className: "min-h-11 rounded-xl border border-line bg-linen px-3 text-sm"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: heardAs,
						onChange: (event) => setHeardAs(event.target.value),
						placeholder: "Often heard as, comma separated",
						maxLength: 120,
						className: "min-h-11 rounded-xl border border-line bg-linen px-3 text-sm"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "submit",
						className: "inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-line px-4 text-sm font-medium",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), "Add spelling"]
					})
				]
			})
		] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "text-sm font-medium",
				children: "Snippets"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: "Say the cue, get the whole block."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-3 flex flex-col gap-2",
				children: snippets.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-start justify-between gap-2 rounded-2xl bg-linen px-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "block text-sm font-medium",
							children: [
								"“",
								item.cue,
								"”"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-0.5 block text-xs leading-normal text-muted",
							children: item.expansion
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": `Remove snippet ${item.cue}`,
						onClick: () => removeSnippet(item.id),
						className: "flex size-11 shrink-0 items-center justify-center text-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
					})]
				}, item.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				className: "mt-3 flex flex-col gap-2",
				onSubmit: (event) => {
					event.preventDefault();
					if (!cue.trim() || !expansion.trim()) return;
					addSnippet(cue, expansion);
					setCue("");
					setExpansion("");
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: cue,
						onChange: (event) => setCue(event.target.value),
						placeholder: "Cue, like “send my calendar”",
						maxLength: 48,
						className: "min-h-11 rounded-xl border border-line bg-linen px-3 text-sm"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						value: expansion,
						onChange: (event) => setExpansion(event.target.value),
						placeholder: "Text to insert",
						maxLength: 280,
						className: "min-h-20 rounded-xl border border-line bg-linen px-3 py-2 text-sm"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "submit",
						className: "inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-line px-4 text-sm font-medium",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), "Add snippet"]
					})
				]
			})
		] })]
	});
}
function HistoryList({ history, onRestore, removeHistory }) {
	if (history.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-sm text-muted",
		children: "Cleaned drafts show up here, on this device."
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
		className: "flex flex-col gap-2",
		children: history.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
			className: "flex items-stretch gap-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => onRestore(item),
				className: "min-h-12 min-w-0 flex-1 rounded-2xl bg-linen px-3 py-2 text-left",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block truncate text-sm font-medium",
					children: item.polished.replace(/\s+/g, " ")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "mt-0.5 block text-xs text-muted tabular-nums",
					children: [
						item.style,
						" · ",
						ago(item.at)
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				"aria-label": "Remove from history",
				onClick: () => removeHistory(item.id),
				className: "flex w-11 shrink-0 items-center justify-center text-muted",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
			})]
		}, item.id))
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Studio, {});
}
export { Home as component };

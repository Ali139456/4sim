// Translations without React or the store, so they can be used in tests and plain functions.
import type { Lang } from "./types";
import { PHRASE_GROUPS } from "./i18n-phrases";

export const LANGS: { code: Lang; label: string; native: string }[] = [
  { code: "en", label: "English", native: "English" },
  { code: "fi", label: "Finnish", native: "Suomi" },
  { code: "el", label: "Greek", native: "Ελληνικά" },
  { code: "it", label: "Italian", native: "Italiano" },
  { code: "sr", label: "Serbian", native: "Srpski" },
  { code: "pt", label: "Portuguese", native: "Português" },
];

type Dict = Record<string, string>;

const en: Dict = {
  home: "Home",
  library: "Library",
  builder: "Builder",
  agents: "Agents",
  knowledge: "Knowledge base",
  results: "Results",
  settings: "Settings",
  myTraining: "My training",
  newSimulation: "New simulation",
  play: "Play",
  publish: "Publish",
  published: "Published",
  draft: "Draft",
  edit: "Edit",
  search: "Search",
  signOut: "Sign out",
  cast: "Cast",
  flow: "Flow",
  scoring: "KPIs & scoring",
  details: "Details",
  continue: "Continue",
  send: "Send",
  typeMessage: "Type your reply…",
  aiCharacter: "AI character",
  production: "Production",
  quality: "Quality",
  safety: "Safety",
  morale: "Morale",
  debrief: "Debrief",
  startSimulation: "Start simulation",
  welcome: "Welcome back",
};

const fi: Dict = {
  home: "Etusivu",
  library: "Kirjasto",
  builder: "Rakentaja",
  agents: "Agentit",
  knowledge: "Tietopankki",
  results: "Tulokset",
  settings: "Asetukset",
  myTraining: "Koulutukseni",
  newSimulation: "Uusi simulaatio",
  play: "Pelaa",
  publish: "Julkaise",
  published: "Julkaistu",
  draft: "Luonnos",
  edit: "Muokkaa",
  search: "Hae",
  signOut: "Kirjaudu ulos",
  cast: "Roolitus",
  flow: "Kulku",
  scoring: "Mittarit ja pisteytys",
  details: "Tiedot",
  continue: "Jatka",
  send: "Lähetä",
  typeMessage: "Kirjoita vastauksesi…",
  aiCharacter: "Tekoälyhahmo",
  production: "Tuotanto",
  quality: "Laatu",
  safety: "Turvallisuus",
  morale: "Työilmapiiri",
  debrief: "Purku",
  startSimulation: "Aloita simulaatio",
  welcome: "Tervetuloa takaisin",
};

const el: Dict = {
  home: "Αρχική",
  library: "Βιβλιοθήκη",
  builder: "Δημιουργός",
  agents: "Πράκτορες",
  knowledge: "Βάση γνώσης",
  results: "Αποτελέσματα",
  settings: "Ρυθμίσεις",
  myTraining: "Η εκπαίδευσή μου",
  newSimulation: "Νέα προσομοίωση",
  play: "Έναρξη",
  publish: "Δημοσίευση",
  published: "Δημοσιευμένο",
  draft: "Πρόχειρο",
  edit: "Επεξεργασία",
  search: "Αναζήτηση",
  signOut: "Αποσύνδεση",
  cast: "Διανομή ρόλων",
  flow: "Ροή",
  scoring: "Δείκτες και βαθμολογία",
  details: "Λεπτομέρειες",
  continue: "Συνέχεια",
  send: "Αποστολή",
  typeMessage: "Γράψτε την απάντησή σας…",
  aiCharacter: "Χαρακτήρας ΤΝ",
  production: "Παραγωγή",
  quality: "Ποιότητα",
  safety: "Ασφάλεια",
  morale: "Ηθικό",
  debrief: "Απολογισμός",
  startSimulation: "Έναρξη προσομοίωσης",
  welcome: "Καλώς ήρθατε ξανά",
};

const it: Dict = {
  home: "Home",
  library: "Libreria",
  builder: "Editor",
  agents: "Agenti",
  knowledge: "Base di conoscenza",
  results: "Risultati",
  settings: "Impostazioni",
  myTraining: "La mia formazione",
  newSimulation: "Nuova simulazione",
  play: "Avvia",
  publish: "Pubblica",
  published: "Pubblicata",
  draft: "Bozza",
  edit: "Modifica",
  search: "Cerca",
  signOut: "Esci",
  cast: "Personaggi",
  flow: "Flusso",
  scoring: "KPI e punteggio",
  details: "Dettagli",
  continue: "Continua",
  send: "Invia",
  typeMessage: "Scrivi la tua risposta…",
  aiCharacter: "Personaggio IA",
  production: "Produzione",
  quality: "Qualità",
  safety: "Sicurezza",
  morale: "Morale",
  debrief: "Debriefing",
  startSimulation: "Avvia simulazione",
  welcome: "Bentornato",
};

const sr: Dict = {
  home: "Početna",
  library: "Biblioteka",
  builder: "Graditelj",
  agents: "Agenti",
  knowledge: "Baza znanja",
  results: "Rezultati",
  settings: "Podešavanja",
  myTraining: "Moja obuka",
  newSimulation: "Nova simulacija",
  play: "Pokreni",
  publish: "Objavi",
  published: "Objavljeno",
  draft: "Nacrt",
  edit: "Izmeni",
  search: "Pretraga",
  signOut: "Odjava",
  cast: "Uloge",
  flow: "Tok",
  scoring: "KPI i bodovanje",
  details: "Detalji",
  continue: "Nastavi",
  send: "Pošalji",
  typeMessage: "Upišite odgovor…",
  aiCharacter: "AI lik",
  production: "Proizvodnja",
  quality: "Kvalitet",
  safety: "Bezbednost",
  morale: "Moral",
  debrief: "Analiza",
  startSimulation: "Pokreni simulaciju",
  welcome: "Dobro došli nazad",
};

const pt: Dict = {
  home: "Início",
  library: "Biblioteca",
  builder: "Construtor",
  agents: "Agentes",
  knowledge: "Base de conhecimento",
  results: "Resultados",
  settings: "Definições",
  myTraining: "A minha formação",
  newSimulation: "Nova simulação",
  play: "Jogar",
  publish: "Publicar",
  published: "Publicado",
  draft: "Rascunho",
  edit: "Editar",
  search: "Pesquisar",
  signOut: "Terminar sessão",
  cast: "Elenco",
  flow: "Fluxo",
  scoring: "KPI e pontuação",
  details: "Detalhes",
  continue: "Continuar",
  send: "Enviar",
  typeMessage: "Escreva a sua resposta…",
  aiCharacter: "Personagem de IA",
  production: "Produção",
  quality: "Qualidade",
  safety: "Segurança",
  morale: "Moral",
  debrief: "Balanço",
  startSimulation: "Iniciar simulação",
  welcome: "Bem-vindo de volta",
};

const DICTS: Record<Lang, Dict> = { en, fi, el, it, sr, pt };

/** Speech-recognition / synthesis locale per language. */
export const SPEECH_LOCALE: Record<Lang, string> = {
  en: "en-GB",
  fi: "fi-FI",
  el: "el-GR",
  it: "it-IT",
  sr: "sr-RS",
  pt: "pt-PT",
};

/**
 * Phrase tables (T14): the English text is the key, so `t("Your knowledge check")` works in every
 * language and falls back to English. Each screen group has its own file in ./i18n-phrases.
 */
const PHRASES: Record<Exclude<Lang, "en">, Dict> = {
  fi: {},
  el: {},
  it: {},
  sr: {},
  pt: {},
};
for (const group of PHRASE_GROUPS)
  for (const l of Object.keys(PHRASES) as Exclude<Lang, "en">[])
    Object.assign(PHRASES[l], group[l]);

export type Vars = Record<string, string | number>;
const fill = (s: string, v?: Vars) =>
  v ? s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)) : s;

/** Translate a key or an English phrase, with {placeholders}. */
export function translate(lang: Lang, key: string, vars?: Vars): string {
  const hit =
    DICTS[lang][key] ??
    (lang !== "en" ? PHRASES[lang][key] : undefined) ??
    en[key] ??
    key;
  return fill(hit, vars);
}

export interface T {
  (key: string, vars?: Vars): string;
  /** Plural: tn(3, "{n} learner", "{n} learners"). Both forms are phrase keys. */
  n: (count: number, one: string, many: string, vars?: Vars) => string;
  lang: Lang;
}

export function makeT(lang: Lang): T {
  const t = ((key: string, vars?: Vars) => translate(lang, key, vars)) as T;
  t.n = (count, one, many, vars) =>
    translate(lang, count === 1 ? one : many, { n: count, ...vars });
  t.lang = lang;
  return t;
}

/** Every phrase used with t() that has no translation in `lang` (for tests and the translation check). */
export const missingPhrases = (lang: Exclude<Lang, "en">, phrases: string[]) =>
  phrases.filter((p) => !(p in PHRASES[lang]) && !(p in DICTS[lang]));

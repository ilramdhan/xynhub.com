import type { Locale } from "@/server/api/generated";

export const BASE = "/dev/prototypes/mulai";

export type Tone = "blue" | "sun" | "coral" | "ink" | "sky";

/** The color field that belongs to a service or a case study. */
export const tones: Record<string, Tone> = {
  "custom-software": "sun",
  "it-consulting": "sky",
  "developer-talent": "coral",
  "cloud-infrastructure": "ink",
  "product-design": "coral",
  "maintenance-support": "sky",
  "semi-erp-manufacturing": "sun",
  "retail-pos": "coral",
  "industrial-cmms": "sky",
  "kubernetes-monitoring": "ink",
  "personal-finance-app": "coral",
  "golang-grpc-platform": "ink",
};

/** These two are the founder's own projects, so there is no client "before". */
export const personal = ["personal-finance-app", "golang-grpc-platform"];

/** Choices taken from the `problem` of a client project, with the service that fits it. */
export const problems = [
  { slug: "semi-erp-manufacturing", service: "custom-software" },
  { slug: "retail-pos", service: "custom-software" },
  { slug: "industrial-cmms", service: "custom-software" },
  { slug: "kubernetes-monitoring", service: "cloud-infrastructure" },
] as const;

const id = {
  question: "Apa yang Anda butuhkan?",
  needs: "Saya butuh",
  problems: "Keadaan saya mirip ini",
  choices: {
    "custom-software": "Aplikasi sesuai kebutuhan saya",
    "it-consulting": "Masukan sebelum memilih teknologi",
    "developer-talent": "Developer untuk tim saya",
    "cloud-infrastructure": "Server, rilis otomatis, dan monitoring",
    "product-design": "Desain antarmuka dan prototipe",
    "maintenance-support": "Perawatan aplikasi yang sudah jalan",
    "semi-erp-manufacturing": "HR dan keuangan masih di spreadsheet",
    "retail-pos": "Kasir masih manual",
    "industrial-cmms": "Jadwal perawatan mesin sulit dilacak",
    "kubernetes-monitoring": "Rilis aplikasi manual dan berisiko",
  } as Record<string, string>,
  change: "Ganti pilihan",
  does: "Yang kami kerjakan",
  built: "Yang pernah dibangun founder kami",
  noCase:
    "Belum ada studi kasus untuk layanan ini, jadi tanyakan saja hal yang ingin Anda pastikan.",
  asked: "Yang perlu Anda tahu dulu",
  caseProblem: "Masalahnya",
  caseBuilt: "Yang dibangun",
  hello: "Halo XYN, saya ingin membahas: {topic}.",
  before: "Sebelum tanda tangan",
  after: "Setelah Anda setuju",
  whenBefore: "Sebelumnya",
  whenAfter: "Sesudahnya",
  whyMade: "Alasan dibuat",
  gained: "Yang didapat",
  bridge: "Yang mengubahnya",
  bridgePersonal: "Yang dibangun",
  toOutcome: "Langsung ke hasilnya",
  inside: "Isi sistemnya",
};

const en: typeof id = {
  question: "What do you need?",
  needs: "I need",
  problems: "My situation looks like this",
  choices: {
    "custom-software": "An application built for my needs",
    "it-consulting": "Advice before choosing technology",
    "developer-talent": "Developers for my team",
    "cloud-infrastructure": "Servers, automated releases, and monitoring",
    "product-design": "Interface design and prototypes",
    "maintenance-support": "Upkeep for an application already running",
    "semi-erp-manufacturing": "HR and finance still run on spreadsheets",
    "retail-pos": "Our cash register is still manual",
    "industrial-cmms": "Machine maintenance is hard to track",
    "kubernetes-monitoring": "Our releases are manual and risky",
  },
  change: "Change my choice",
  does: "What we do",
  built: "What our founder has built",
  noCase: "There is no case study for this service yet, so ask us anything you want to be sure of.",
  asked: "Good to know first",
  caseProblem: "The problem",
  caseBuilt: "What was built",
  hello: "Hello XYN, I would like to discuss: {topic}.",
  before: "Before you sign",
  after: "Once you agree",
  whenBefore: "Before",
  whenAfter: "After",
  whyMade: "Why it was made",
  gained: "What came of it",
  bridge: "What changed it",
  bridgePersonal: "What was built",
  toOutcome: "Go straight to the result",
  inside: "Inside the system",
};

export const copy: Record<Locale, typeof id> = { id, en };

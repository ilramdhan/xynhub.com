import type { Locale } from "next-intl";

// Every fact here is in docs/CONTENT.md, messages/ or the case study data.
const id = {
  title: "Prototipe Bedah Kasus",
  problem:
    "Absensi, gaji, dan keuangan sebuah perusahaan tekstil tersebar di spreadsheet terpisah.",
  builder: "Ilham Ramadhan, founder kami, membangun sistemnya sendirian.",
  read: "Baca studi kasus lengkapnya",
  others: "Lima sistem lain",
  othersBody: "Gambar kecil ini denah sistemnya. Setiap blok adalah satu bagian.",
  outcome: "Hasilnya",
  inside: "Semua blok adalah bagian dari {system}. Garis menunjukkan hubungan antarbagian.",
  insideOnly: "Semua blok adalah bagian dari {system}.",
  hint: "Pilih satu bagian untuk melihat hubungannya. Dengan mouse, bagian itu bisa ditarik.",
  hintTouch: "Pilih satu bagian untuk melihat hubungannya.",
  from: "Garis masuk dari {list}.",
  to: "Garis keluar ke {list}.",
  alone: "Tanpa garis ke bagian lain.",
  outside: "Tidak tercatat sebagai bagian dari {system}: {list}.",
};

const en: typeof id = {
  title: "Case Dissection prototype",
  problem: "A textile company kept attendance, payroll, and finance in separate spreadsheets.",
  builder: "Ilham Ramadhan, our founder, built the system on his own.",
  read: "Read the full case study",
  others: "Five more systems",
  othersBody: "Each small drawing is the plan of that system. Every block is one part.",
  outcome: "The result",
  inside: "Every block is a part of {system}. The lines show how the parts connect.",
  insideOnly: "Every block is a part of {system}.",
  hint: "Choose a part to see what it connects to. With a mouse, you can pull it.",
  hintTouch: "Choose a part to see what it connects to.",
  from: "Line in from {list}.",
  to: "Line out to {list}.",
  alone: "No line to another part.",
  outside: "Not recorded as a part of {system}: {list}.",
};

export const copy = (locale: Locale) => ({ id, en })[locale];

export const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");

/** Case study outcomes come without a full stop. */
export const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

export const base = "/dev/prototypes/bedah";

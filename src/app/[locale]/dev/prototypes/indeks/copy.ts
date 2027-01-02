// Copy that only this prototype needs. Everything else comes from messages/.
export const copy = {
  id: {
    project: "Proyek",
    service: "Layanan",
    summary: "Ringkasan",
    highlight: "Sorot proyek menurut layanan",
    none: "Tanpa sorotan",
    match: "Sesuai layanan",
    parts: "Bagian sistem",
    relatedServices: "Layanan terkait",
    diagram: "Diagram sistem",
    inside: "Semua kotak di bawah adalah bagian dari {system}.",
    arrows: "Panah menunjukkan bagian mana yang terhubung, dan ke arah mana.",
  },
  en: {
    project: "Project",
    service: "Service",
    summary: "Summary",
    highlight: "Highlight projects by service",
    none: "No highlight",
    match: "Matches the service",
    parts: "System parts",
    relatedServices: "Related services",
    diagram: "System diagram",
    inside: "Every box below is part of {system}.",
    arrows: "Arrows show which parts connect, and in which direction.",
  },
} as const;

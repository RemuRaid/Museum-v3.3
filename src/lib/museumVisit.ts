export type MuseumNote = { title: string; label: string; room: string };

const storageKey = "museum-v3.3-journal";

export function museumVisit() {
  let entries: Record<string, string> = {};
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
    if (saved && typeof saved === "object" && !Array.isArray(saved))
      entries = Object.fromEntries(Object.entries(saved).filter(([,value]) => typeof value === "string"));
  } catch { /* The visit still works with storage disabled. */ }
  return {
    has(id: string) { return Boolean(entries[id]); },
    record(id: string, description: string) {
      if (entries[id]) return;
      entries[id] = description;
      try { localStorage.setItem(storageKey, JSON.stringify(entries)); } catch { /* Session-only journal. */ }
    },
    journal(): MuseumNote {
      return {
        room: "Museum of Worlds",
        title: "Visitor Journal",
        label: Object.entries(entries).filter(([id]) => id !== "journal").map(([,note]) => note).join("\n\n") ||
          "The pages are yours to fill. Try the garden terrace, or ask at the information desk for a place to start.",
      };
    },
  };
}

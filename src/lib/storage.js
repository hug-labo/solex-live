// Sauvegarde locale des circuits (navigateur) + import / export JSON.
// En V2, ces fonctions pourront être branchées sur la base Supabase.

const KEY = 'solex.circuits.v1';
const ACTIVE = 'solex.activeCircuit.v1';

export function loadCircuits() {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter(isCircuit) : [];
  } catch {
    return [];
  }
}

export function saveCircuits(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveId() {
  try { return localStorage.getItem(ACTIVE); } catch { return null; }
}

export function saveActiveId(id) {
  try { localStorage.setItem(ACTIVE, id); } catch { /* stockage indisponible */ }
}

const SETTINGS = 'solex.settings.v1';
const THEME = 'solex.theme.v1';

export function loadSettings() {
  try { return JSON.parse(localStorage.getItem(SETTINGS)) || {}; } catch { return {}; }
}

export function saveSettings(s) {
  try { localStorage.setItem(SETTINGS, JSON.stringify(s)); } catch { /* stockage indisponible */ }
}

export function loadTheme() {
  try { return localStorage.getItem(THEME) || 'dark'; } catch { return 'dark'; }
}

export function saveTheme(t) {
  try { localStorage.setItem(THEME, t); } catch { /* stockage indisponible */ }
}

/** Export des tours au format CSV (séparateur « ; » et virgule décimale pour Excel en français). */
export function exportLapsCsv(laps, circuitName, nSectors) {
  const sec = (ms) => (ms == null ? '' : (ms / 1000).toFixed(3).replace('.', ','));
  const header = ['Tour', 'Heure de début', 'Temps (s)', ...Array.from({ length: nSectors }, (_, i) => `S${i + 1} (s)`), 'Stand'];
  const rows = laps.map((l) => [
    l.number,
    new Date(l.start).toLocaleTimeString('fr-FR'),
    sec(l.time),
    ...Array.from({ length: nSectors }, (_, i) => sec(l.sectors[i])),
    l.pit ? 'oui' : '',
  ]);
  const csv = '﻿' + [header, ...rows].map((r) => r.join(';')).join('\r\n');
  const date = new Date().toISOString().slice(0, 10);
  download(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `tours-${slug(circuitName)}-${date}.csv`);
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportCircuit(circuit) {
  download(new Blob([JSON.stringify(circuit, null, 2)], { type: 'application/json' }), `${slug(circuit.name)}.circuit.json`);
}

export async function importCircuitFile(file) {
  const data = JSON.parse(await file.text());
  if (!isCircuit(data)) throw new Error('Fichier de circuit invalide');
  return { ...data, id: 'c' + Date.now().toString(36), updatedAt: Date.now() };
}

// ---------- circuits partagés (fichier public/circuits.json du dépôt GitHub) ----------

/** Télécharge les circuits publiés avec le site. Renvoie [] si le fichier est absent ou illisible. */
export async function fetchSharedCircuits() {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}circuits.json`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data) ? data : data?.circuits;
    return Array.isArray(list) ? list.filter(isCircuit) : [];
  } catch {
    return [];
  }
}

/**
 * Fusionne les circuits partagés dans la liste locale. Un circuit est reconnu par son identifiant,
 * à défaut par son nom ; la version la plus récente (updatedAt) l'emporte.
 * Renvoie la même liste si rien ne change.
 */
export function mergeShared(local, shared) {
  let list = local;
  let changed = false;
  for (const s of shared) {
    const i = list.findIndex((c) => c.id === s.id);
    const j = i >= 0 ? i : list.findIndex((c) => c.name.trim().toLowerCase() === s.name.trim().toLowerCase() && c.id !== 'demo');
    if (j < 0) {
      list = [...list, s];
      changed = true;
    } else if ((s.updatedAt || 0) > (list[j].updatedAt || 0)) {
      const id = list[j].id; // garder l'identifiant local (circuit actif, courses déjà créées)
      list = list.map((c, k) => (k === j ? { ...s, id } : c));
      changed = true;
    }
  }
  return changed ? list : local;
}

/** Fichier circuits.json à déposer dans le dossier public/ du dépôt GitHub (le circuit de démo est exclu). */
export function exportSharedCircuits(circuits) {
  const list = circuits.filter((c) => c.id !== 'demo');
  download(new Blob([JSON.stringify(list, null, 2)], { type: 'application/json' }), 'circuits.json');
  return list.length;
}

// ---------- verrou de l'éditeur ----------
// Simple protection contre les fausses manipulations (le site est public et sans serveur :
// ce n'est pas une sécurité forte). Seule l'empreinte SHA-256 du code figure ici.
const EDITOR_HASH = '02f98df238dec8c35f477d21383da6b64c3f46a28801026abea907d0758c1cca';
const UNLOCK = 'solex.editorUnlocked.v1';

export function isEditorUnlocked() {
  try { return localStorage.getItem(UNLOCK) === EDITOR_HASH; } catch { return false; }
}

export async function unlockEditor(code) {
  const norm = code.trim().replace(/[‘’´`]/g, "'"); // apostrophes typographiques des téléphones
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(norm));
  const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (hex !== EDITOR_HASH) return false;
  try { localStorage.setItem(UNLOCK, hex); } catch { /* stockage indisponible */ }
  return true;
}

export function lockEditor() {
  try { localStorage.removeItem(UNLOCK); } catch { /* stockage indisponible */ }
}

function isCircuit(c) {
  return c && typeof c === 'object' && typeof c.name === 'string' && Array.isArray(c.track);
}

function slug(s) {
  return (s || 'circuit').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
}

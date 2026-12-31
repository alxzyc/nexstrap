import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import {
  type Flags,
  type Prefs,
  type Snapshot,
  type Sample,
  type Profile,
  type T,
  message,
  presets,
} from "./model";
type Status = {
  data?: Snapshot;
  sample?: Sample;
  points: Sample[];
  page: number;
  draft?: Profile;
  busy: boolean;
  installingSober?: boolean;
  error: string;
  notice: string;
  pending: number;
};
export const useApp = create<Status>(() => ({
  points: [],
  page: 0,
  busy: false,
  error: "",
  notice: "",
  pending: 0,
}));
export const set = useApp.setState;
export const get = useApp.getState;
export const go = (page: number) => set({ page });
export const t: T = (pt, en) => (get().data?.prefs.language === "en" ? en : pt);
export const active = (p: Prefs) =>
  [...presets, ...p.profiles].find((a) => a.name === p.active) ?? presets[2];
export const fail = (error: unknown) =>
  set({
    notice: "",
    error: message(error instanceof Error ? error.message : String(error), t),
  });
async function refresh() {
  const data = await invoke<Snapshot>("snapshot");
  document.documentElement.lang = data.prefs.language === "pt" ? "pt-BR" : "en";
  document.documentElement.dataset.theme = data.prefs.light ? "light" : "dark";
  set({ data });
}
export async function work(fn: () => Promise<void>, notice = "") {
  if (get().busy) return;
  set({ busy: true, error: "", notice: "" });
  try {
    await fn();
    if (notice) set({ notice });
  } catch (e) {
    fail(e);
  } finally {
    set({ busy: false });
  }
}
export const reload = () => work(refresh);
export const openResource = (resource: string) =>
  work(() => invoke<void>("help_resource", { resource }));
export function setupSober(game: Snapshot["game"]) {
  if (!game.name.includes("Sober") || get().busy) return;
  if (game.status !== "missing" && !game.launch) return;
  const key = "nexstrap.sober.setup.v1";
  if (localStorage.getItem(key)) return;
  localStorage.setItem(key, "1");
  if (!game.launch) return installSober();
}
export const installSober = () =>
  work(async () => {
    set({ installingSober: true });
    try {
      await invoke("install_sober");
      await refresh();
    } finally {
      set({ installingSober: false });
    }
  });
export async function poll() {
  const s = await invoke<Sample>("sample");
  const { points, sample } = get();
  set({
    sample: s,
    points: [...points, s].slice(-40),
    pending: s.running ? 0 : get().pending,
    ...(s.running && get().pending
      ? { notice: t("Player detectado.", "Player detected.") }
      : {}),
  });
  if (sample && sample.running !== s.running && !get().busy) await refresh();
}
export function monitor() {
  let done = false,
    timer: number,
    cycle = 0;
  const tick = async () => {
    try {
      if (!get().data || (++cycle % 6 === 0 && !get().busy)) await refresh();
      if (!done) await poll();
    } catch (e) {
      fail(e);
    }
    if (!done)
      timer = window.setTimeout(
        tick,
        get().pending > Date.now()
          ? 2000
          : get().sample?.running || [2, 6].includes(get().page)
            ? 5000
            : 20000,
      );
  };
  void tick();
  const wake = () => {
    if (!document.hidden && !get().busy) void reload();
  };
  window.addEventListener("focus", wake);
  return () => {
    done = true;
    clearTimeout(timer);
    window.removeEventListener("focus", wake);
  };
}
export function save(prefs: Partial<Prefs>, draft?: Profile) {
  const data = get().data!;
  return work(
    async () => {
      const next = { ...data.prefs, ...prefs };
      await invoke("preferences", { prefs: next });
      set({ data: { ...data, prefs: next }, ...(draft ? { draft } : {}) });
      await refresh();
    },
    t("Salvo localmente", "Saved locally"),
  );
}
export function start(link: string) {
  return work(
    async () => {
      await invoke("launch", { link });
      set({ pending: Date.now() + 20000 });
      window.setTimeout(() => {
        if (!get().sample?.running)
          set({
            pending: 0,
            notice: t(
              "Processo ainda não detectado. Confira o diagnóstico.",
              "Process not detected yet. Check diagnostics.",
            ),
          });
      }, 20000);
      window.setTimeout(() => void poll().catch(fail), 2500);
    },
    t(
      "Solicitação enviada. Aguardando o processo.",
      "Request sent. Waiting for the process.",
    ),
  );
}
export function change(
  action: "apply" | "restore" | "repair",
  flags?: Flags,
  id?: string,
) {
  const game = get().data!.game;
  return work(
    async () => {
      await invoke("change", {
        change: { action, flags, id },
        version: game.versions[0],
        revision: game.config?.revision,
      });
      set({ draft: undefined });
      await refresh();
    },
    t(
      "Gravação conferida. Efeito no jogo não verificado.",
      "Write verified. In-game effect unverified.",
    ),
  );
}
export const discard = (id: string) =>
  work(async () => {
    await invoke("remove_backup", { id });
    await refresh();
  });
export const help = () =>
  work(async () => {
    await invoke("help");
  });
export const download = (kind: string, data?: Flags | Profile) =>
  work(async () => {
    const file = await invoke<string>("export_json", {
      export: { kind, data },
    });
    set({ notice: "Downloads / " + file });
  });

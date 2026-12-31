export const enable = "DFFlagTextureQualityOverrideEnabled",
  texture = "DFIntTextureQualityOverride",
  msaa = "FIntDebugForceMSAASamples";
export const level = "DFIntDebugFRMQualityLevelOverride",
  minGrass = "FIntFRMMinGrassDistance",
  maxGrass = "FIntFRMMaxGrassDistance";
export type Flags = Record<string, number | boolean>;
export type Profile = { name: string; flags: Flags };
export const presets: Profile[] = [
  "Potato",
  "Performance",
  "Balanced",
  "Quality",
  "Custom",
].map((name, i) => ({
  name,
  flags:
    i === 4
      ? ({} as Flags)
      : { [enable]: true, [texture]: i, [msaa]: [1, 1, 2, 4][i] },
}));
export const extreme: Profile = {
  name: "Extreme",
  flags: {
    [enable]: true,
    [texture]: 0,
    [msaa]: 1,
    [level]: 1,
    [minGrass]: 0,
    [maxGrass]: 0,
  },
};
presets.push(extreme);
export type Prefs = {
  language: "pt" | "en";
  light: boolean;
  monitor: boolean;
  launch: "stay" | "minimize" | "close";
  active: string;
  profiles: Profile[];
};
export type Config = {
  revision: string;
  status: string;
  flags: Flags;
  other: number;
};
export type Game = {
  name: string;
  versions: string[];
  status: string;
  launch: boolean;
  links: boolean;
  writable: boolean;
  protocol: boolean;
  config: Config | null;
};
export type Hardware = {
  cpu: string;
  logical: number;
  cores: number | null;
  mhz: number;
  ram: number;
  os: string;
  gpus: { model: string; vram: number; shared: number }[];
  disk: [number, number, string] | null;
  tier: string;
  recommended: string;
  shared: boolean;
};
export type Backup = {
  id: string;
  time: number;
  version: string;
  before: string;
  after: string;
  valid: boolean;
};
export type Snapshot = {
  prefs: Prefs;
  hardware: Hardware;
  game: Game;
  backups: Backup[];
  damaged: number;
  errors: string[];
  version: string;
};
export type Session = {
  start: number;
  duration: number;
  peak_ram: number;
  peak_cpu: number | null;
  peak_gpu?: number | null;
  peak_vram?: number | null;
  revision?: string | null;
  loaded?: boolean;
  samples?: number;
  avg_gpu?: number | null;
  avg_ram?: number | null;
  avg_cpu?: number | null;
  min_available: number;
};
export type Sample = {
  running: boolean;
  cpu: number | null;
  available: number;
  game_ram: number | null;
  game_cpu: number | null;
  game_gpu?: number | null;
  game_vram?: number | null;
  own_ram: number | null;
  session: Session | null;
  history: Session[];
};
export type T = (pt: string, en: string) => string;
export const keys = [enable, texture, msaa, level, minGrass, maxGrass];
export function validate(value: unknown): Flags {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("invalid");
  const f = value as Flags;
  for (const [k, v] of Object.entries(f)) {
    if (k === enable && typeof v === "boolean") continue;
    if (
      typeof v === "number" &&
      ((k === texture && [0, 1, 2, 3].includes(v)) ||
        (k === msaa && [1, 2, 4, 8].includes(v)) ||
        (k === level && v === 1) ||
        ((k === minGrass || k === maxGrass) && v === 0))
    )
      continue;
    throw Error("unsupported");
  }
  if (minGrass in f !== maxGrass in f) throw Error("grass");
  if (texture in f !== (f[enable] === true)) throw Error("pair");
  return f;
}
export function imported(raw: string, profile: boolean): Profile {
  let p;
  try {
    p = JSON.parse(raw);
  } catch {
    throw Error("invalid");
  }
  if (!profile) return { name: "Custom", flags: validate(p) };
  if (
    !p ||
    typeof p.name !== "string" ||
    !p.name.trim() ||
    p.name.length > 40 ||
    Object.keys(p).length !== 2
  )
    throw Error("name");
  return { name: p.name.trim(), flags: validate(p.flags) };
}
export function edit(flags: Flags, key: string, v: string) {
  const f = { ...flags };
  if (v === "") delete f[key];
  else f[key] = key === enable ? v === "true" : Number(v);
  if (key === texture) {
    if (v === "") delete f[enable];
    else f[enable] = true;
  }
  if (key === enable) {
    if (f[key] === true) f[texture] ??= 1;
    else delete f[texture];
  }
  if (key === minGrass || key === maxGrass) {
    if (v === "") {
      delete f[minGrass];
      delete f[maxGrass];
    } else f[minGrass] = f[maxGrass] = 0;
  }
  return f;
}
export const diff = (a: Flags, b: Flags) => keys.filter((k) => a[k] !== b[k]);
export const gb = (n?: number | null) =>
  n == null ? "—" : (n / 2 ** 30).toFixed(1) + " GiB";
export const mb = (n?: number | null) =>
  n == null ? "—" : Math.round(n / 2 ** 20) + " MiB";
export const percent = (n?: number | null) =>
  n == null ? "—" : Math.round(n) + "%";
export const duration = (n: number) =>
  Math.floor(n / 60) + "m " + (n % 60) + "s";
export const date = (n: number) =>
  new Date(n * 1000).toLocaleString(document.documentElement.lang);
export function message(k: string, t: T) {
  const labels: Record<string, string> = {
    ready: t("Pronto para jogar", "Ready to play"),
    missing: t("Não encontrado", "Not found"),
    flatpak: t("Flatpak ausente", "Flatpak missing"),
    protocol: t(
      "Protocolo ausente ou divergente",
      "Protocol missing or mismatched",
    ),
    grass: t(
      "As duas distâncias de grama devem ser definidas juntas.",
      "Set both grass distances together.",
    ),
    experimental: t("Experimental · Sober", "Experimental · Sober"),
    ok: t("JSON válido", "Valid JSON"),
    corrupt: t("JSON corrompido", "Corrupted JSON"),
    invalid: t("Configuração inválida", "Invalid configuration"),
    unsupported: t("Opção ou valor sem suporte", "Unsupported option or value"),
    sober_install: t(
      "Falha ao instalar o Sober pelo Flathub. Confira a conexão e tente novamente.",
      "Sober installation from Flathub failed. Check your connection and retry.",
    ),
    link: t(
      "Use o ID ou um link público do Roblox sem parâmetros.",
      "Use a place ID or public Roblox link without parameters.",
    ),
    name: t(
      "Nome inválido, reservado ou repetido.",
      "Invalid, reserved or duplicate name.",
    ),
    pair: t(
      "Ative a substituição e escolha uma textura.",
      "Enable override and choose a texture.",
    ),
    conflict: t(
      "O arquivo mudou. Atualize e revise.",
      "File changed. Refresh and review.",
    ),
    path: t("Caminho bloqueado", "Path blocked"),
    access: t("Acesso negado", "Access denied"),
    large: t(
      "Tamanho ou quantidade acima do limite",
      "Size or count limit exceeded",
    ),
    busy: t(
      "Jogo ativo ou iniciando. Aguarde.",
      "Game running or starting. Please wait.",
    ),
    launch: t("Falha ao abrir o aplicativo", "Could not open application"),
    write: t("Falha ao gravar", "Write failed"),
    rollback: t(
      "Confira o arquivo e o backup antes de continuar.",
      "Check file and backup before continuing.",
    ),
    damaged: t("Backup inválido", "Invalid backup"),
    same: t("Nenhuma mudança", "No changes"),
    full: t(
      "Limite de 40 cópias. Remova uma em Ajustes.",
      "40 backups reached. Remove one in Settings.",
    ),
    prefs: t(
      "Ajustes inválidos. Ao salvar, uma cópia será guardada.",
      "Invalid preferences. Saving will preserve a copy.",
    ),
    history: t("Histórico ilegível", "Unreadable history"),
    window: t("Falha ao controlar a janela", "Window action failed"),
  };
  return (
    labels[k] ?? t("Falha na comunicação local", "Local communication failed")
  );
}

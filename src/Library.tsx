import { useState, type ChangeEvent } from "react";
import {
  Upload,
  Download,
  Check,
  Copy,
  RefreshCw,
  Trash2,
  Search,
} from "lucide-react";
import {
  t,
  go,
  useApp,
  set,
  active,
  fail,
  change,
  save,
  download,
} from "./store";
import {
  type Profile,
  msaa,
  level,
  minGrass,
  maxGrass,
  extreme,
  texture,
  enable,
  presets,
  diff,
  edit,
  imported,
  message,
} from "./model";

function Import({ profile = false }: { profile?: boolean }) {
  const prefs = useApp((s) => s.data!.prefs);
  async function read(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 65536) throw Error("large");
      const p = imported(await file.text(), profile);
      if (profile) {
        await save({ profiles: [...prefs.profiles, p], active: p.name }, p);
      } else
        set({
          draft: p,
          error: "",
          notice: t("Importado para revisão", "Imported for review"),
        });
    } catch (err) {
      fail(err);
    }
  }
  return (
    <label className="button">
      <Upload />
      {t("Importar", "Import")}
      <input type="file" accept=".json" className="sr-only" onChange={read} />
    </label>
  );
}

function Profiles() {
  const { data, draft } = useApp();
  const p = data!.prefs;
  const current = active(p);
  const custom = p.profiles.includes(current);
  const [name, input] = useState("");
  const profiles = [...presets, ...p.profiles];
  const create = (source: Profile, rename = false) => {
    const item = { name: name.trim(), flags: source.flags };
    const list = rename
      ? p.profiles.map((a) => (a === current ? item : a))
      : [...p.profiles, item];
    void save({ active: item.name, profiles: list }, item);
  };
  return (
    <div className="stack">
      <div className="between">
        <p>
          {t(
            "Selecione um perfil para revisar antes de gravar.",
            "Choose a profile to review before writing.",
          )}
        </p>
        <Import profile />
      </div>
      <section className="list">
        {profiles.map((a) => (
          <button
            className={"option " + (a === current ? "selected" : "")}
            key={a.name}
            onClick={() => {
              input("");
              void save({ active: a.name }, a);
            }}
          >
            <b>{a.name}</b>
            <small>
              {a.name === data!.hardware.recommended
                ? t("Recomendado", "Recommended")
                : ""}
            </small>
            <span>
              {t("Textura", "Texture")} {a.flags[texture] ?? "—"} · MSAA{" "}
              {a.flags[msaa] ?? "—"}
            </span>
            {a === current ? <Check /> : <span />}
          </button>
        ))}
      </section>
      <section className="stack">
        <h3>{current.name}</h3>
        <div className="row wrap">
          <button
            className="primary"
            onClick={() => {
              set({ draft: current });
              go(3);
            }}
          >
            {t("Revisar e editar", "Review and edit")}
          </button>
          <button onClick={() => download("profile", current)}>
            <Download />
            {t("Exportar", "Export")}
          </button>
          {custom && (
            <button
              onClick={() => {
                if (confirm(t("Excluir este perfil?", "Delete this profile?")))
                  void save(
                    {
                      profiles: p.profiles.filter((a) => a !== current),
                      active: "Balanced",
                    },
                    presets[2],
                  );
              }}
            >
              <Trash2 />
              {t("Excluir", "Delete")}
            </button>
          )}
        </div>
        <div className="row wrap">
          <input
            aria-label={t("Nome do perfil", "Profile name")}
            value={name}
            maxLength={40}
            placeholder={t("Novo nome", "New name")}
            onChange={(e) => input(e.target.value)}
          />
          <button disabled={!name.trim()} onClick={() => create(current)}>
            <Copy />
            {t("Duplicar", "Duplicate")}
          </button>
          {custom && (
            <button
              disabled={!name.trim()}
              onClick={() => create(current, true)}
            >
              {t("Renomear", "Rename")}
            </button>
          )}
          <button
            disabled={!name.trim()}
            onClick={() => create(draft ?? presets[4])}
          >
            {draft
              ? t("Salvar rascunho como", "Save draft as")
              : t("Criar vazio", "Create empty")}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function Library() {
  const { data, draft, page, sample, busy, pending } = useApp();
  const { prefs: p, game: g } = data!;
  const [q, search] = useState(""),
    [category, filter] = useState("all"),
    [status, show] = useState("all");
  if (page === 5) return <Profiles />;
  const fast = page === 4;
  const config = g.config,
    base = config?.flags ?? {},
    profile = active(p),
    f = draft?.flags ?? profile.flags;
  const changed = diff(base, f);
  const can =
    g.writable &&
    config?.status !== "corrupt" &&
    sample &&
    !sample.running &&
    !busy &&
    !pending;
  const registry = [
    {
      key: enable,
      label: t("Substituir qualidade de textura", "Override texture quality"),
      desc: t(
        "Ativa o nível manual abaixo.",
        "Enables the manual level below.",
      ),
      values: ["true", "false"],
    },
    {
      key: texture,
      label: t("Qualidade das texturas", "Texture quality"),
      desc: t(
        "De 0 (menor detalhe) a 3 (maior detalhe).",
        "From 0 (least detail) to 3 (most detail).",
      ),
      values: [0, 1, 2, 3],
    },
    {
      key: msaa,
      label: t("Suavização de bordas", "Anti-aliasing"),
      desc: t(
        "Mais amostras exigem mais da GPU.",
        "More samples increase GPU demand.",
      ),
      values: [1, 2, 4, 8],
    },
    {
      key: level,
      label: t("Detalhe da renderização", "Rendering detail"),
      desc: t(
        "Nível 1 reduz o detalhe e a distância de desenho. Pode afetar a visibilidade.",
        "Level 1 reduces detail and draw distance. Visibility may be affected.",
      ),
      values: [1],
    },
    {
      key: minGrass,
      label: t("Grama · distância mínima", "Grass · minimum distance"),
      desc: t(
        "Zero solicita a redução da grama de terreno. As duas distâncias mudam juntas.",
        "Zero requests less terrain grass. Both distances change together.",
      ),
      values: [0],
    },
    {
      key: maxGrass,
      label: t("Grama · distância máxima", "Grass · maximum distance"),
      desc: t(
        "Não afeta vegetação criada com modelos.",
        "Does not affect vegetation made with models.",
      ),
      values: [0],
    },
  ].filter(
    (r) =>
      !fast ||
      ((r.key + r.label).toLowerCase().includes(q.toLowerCase()) &&
        (category === "all" ||
          ([msaa, level].includes(r.key)
            ? "render"
            : [minGrass, maxGrass].includes(r.key)
              ? "terrain"
              : "texture") === category) &&
        (status === "all" ||
          status === (g.writable ? "available" : "offline"))),
  );
  const auto = t("Padrão do jogo", "Game default");
  const format = (v: unknown) => (v == null ? auto : String(v));
  return (
    <div className="stack">
      <div className="between wrap">
        <div className="row">
          <h3>{draft?.name ?? p.active}</h3>
          <span className="badge">
            {config?.status === "ok" && !changed.length
              ? t("Igual ao arquivo", "Matches file")
              : t("Prévia", "Preview")}
          </span>
        </div>
        <div className="row wrap">
          {fast && (
            <>
              <Import />
              <button onClick={() => download("flags", f)}>
                <Download />
                JSON
              </button>
            </>
          )}
          <button onClick={() => set({ draft: undefined })}>
            <RefreshCw />
            {t("Repor perfil", "Reset draft")}
          </button>
        </div>
      </div>
      {!fast && (
        <div className="between wrap">
          <p>
            {t(
              "Extreme prioriza carga gráfica mínima e reduz a qualidade visual.",
              "Extreme minimizes requested graphics detail at the cost of visual quality.",
            )}
          </p>
          <button onClick={() => save({ active: extreme.name }, extreme)}>
            {t("Selecionar Extreme", "Select Extreme")}
          </button>
        </div>
      )}
      {fast && (
        <div className="row wrap">
          <Search />
          <input
            placeholder={t("Buscar identificador", "Find identifier")}
            aria-label={t("Buscar", "Search")}
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <select
            aria-label={t("Categoria", "Category")}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="all">{t("Categorias", "Categories")}</option>
            <option value="texture">{t("Texturas", "Textures")}</option>
            <option value="render">{t("Renderização", "Rendering")}</option>
            <option value="terrain">{t("Terreno", "Terrain")}</option>
          </select>
          <select aria-label="Status" onChange={(e) => show(e.target.value)}>
            <option value="all">Status</option>
            <option value="available">{t("Gravável", "Writable")}</option>
            <option value="offline">{t("Indisponível", "Unavailable")}</option>
          </select>
        </div>
      )}
      <section>
        {!registry.length && <p>{t("Sem resultados.", "No results.")}</p>}
        {registry.map((r) => (
          <label className="line" key={r.key}>
            <span>
              <b>{r.label}</b>
              <small>{r.desc}</small>
              {fast && (
                <code>
                  {r.key} · {r.key === enable ? "boolean" : "int"}
                </code>
              )}
            </span>
            <select
              value={String(f[r.key] ?? "")}
              onChange={(e) =>
                set({
                  draft: {
                    name: "Custom",
                    flags: edit(f, r.key, e.target.value),
                  },
                })
              }
            >
              <option value="">{auto}</option>
              {r.values.map((v) => (
                <option key={v} value={v}>
                  {v === "true"
                    ? t("Ativado", "On")
                    : v === "false"
                      ? t("Desativado", "Off")
                      : v}
                </option>
              ))}
            </select>
          </label>
        ))}
      </section>
      <p>
        {t(
          "Lista permitida do Roblox · Windows · 30/12/2026. Valores experimentais. Saia também pela bandeja antes de reiniciar. Reconhecimento e efeito não verificados. FPS pelo menu do jogo.",
          "Roblox allowlist · Windows · 2026-12-30. Experimental values. Exit Player from the tray before restarting. Recognition and effect unverified. Set FPS in game.",
        )}
      </p>
      {fast && (
        <code className="select-text break-all">
          https://devforum.roblox.com/t/3966569
        </code>
      )}
      <section className="stack">
        <div className="between">
          <h3>
            {t("Alterações no arquivo", "File changes")} · {changed.length}
          </h3>
          <button className="textBtn" onClick={() => go(7)}>
            {t("Backups e restauração", "Backups and restore")}
          </button>
        </div>
        {!g.writable ? (
          <p className="warn">
            {t(
              "Só é possível editar o perfil local. Player compatível não detectado ou arquivo inacessível.",
              "Local profile editing only. No compatible Player or file inaccessible.",
            )}
          </p>
        ) : (
          <>
            <p>
              {message(config!.status, t)} · {g.versions[0]} · {config?.other}{" "}
              {t("outras chaves preservadas", "other keys preserved")}
            </p>
            {changed.map((k) => (
              <div className="between wrap" key={k}>
                <code>{k}</code>
                <span>
                  {format(base[k])} → {format(f[k])}
                </span>
              </div>
            ))}
            {sample?.running && (
              <p className="warn">
                {t(
                  "Feche o Player antes de aplicar.",
                  "Close Player before applying.",
                )}
              </p>
            )}
          </>
        )}
        <div className="row wrap">
          <button
            className="primary"
            disabled={!can || !changed.length}
            onClick={() => {
              if (
                confirm(
                  t(
                    "Criar backup e substituir as opções listadas?",
                    "Back up and replace listed settings?",
                  ),
                )
              )
                void change("apply", f);
            }}
          >
            {t("Aplicar com backup", "Apply with backup")}
          </button>
          {draft && p.profiles.includes(profile) && (
            <button
              onClick={() =>
                save(
                  {
                    profiles: p.profiles.map((a) =>
                      a === profile ? { ...a, flags: f } : a,
                    ),
                  },
                  { ...profile, flags: f },
                )
              }
            >
              {t("Salvar em", "Save to")} {p.active}
            </button>
          )}
          <button onClick={() => go(5)}>
            {t("Gerenciar perfis", "Manage profiles")}
          </button>
        </div>
      </section>
    </div>
  );
}

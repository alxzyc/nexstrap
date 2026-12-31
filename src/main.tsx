import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  Gamepad2,
  Gauge,
  Monitor,
  Flag,
  Layers,
  Cpu,
  Stethoscope,
  CircleHelp,
  Settings,
  RefreshCw,
  X,
  Play,
  ArrowUpRight,
  ChevronRight,
  Activity,
  MemoryStick,
  Clock3,
  Check,
  TriangleAlert,
  LoaderCircle,
} from "lucide-react";
import { diff, gb, message, duration, date, percent } from "./model";
import {
  useApp,
  t,
  go,
  set,
  reload,
  monitor,
  start,
  help,
  installSober,
  setupSober,
  active,
} from "./store";
import "./style.css";
const Library = lazy(() => import("./Library"));
const System = lazy(() => import("./System"));
const Problems = lazy(() => import("./Problems"));
const icons = [
  House,
  Gamepad2,
  Gauge,
  Monitor,
  Flag,
  Layers,
  Cpu,
  Stethoscope,
  Settings,
  CircleHelp,
];
const titles = () => [
  t("Início", "Home"),
  t("Jogos", "Games"),
  t("Desempenho", "Performance"),
  t("Gráficos", "Graphics"),
  "FastFlags",
  t("Perfis", "Profiles"),
  "Hardware",
  t("Diagnóstico", "Diagnostics"),
  t("Ajustes", "Settings"),
  t("Problemas", "Troubleshooting"),
];
export function Launch({ games = false }: { games?: boolean }) {
  const { data, sample, pending, busy, installingSober } = useApp();
  const [url, input] = useState("");
  const g = data!.game;
  const missingSober = g.name.includes("Sober") && g.status === "missing";
  const waiting = pending > Date.now();
  return (
    <div className="flex flex-wrap gap-3 items-center">
      {games && g.links && (
        <input
          className="grow"
          aria-label="Place ID"
          maxLength={512}
          placeholder={t(
            "ID ou link da experiência",
            "Place ID or experience link",
          )}
          value={url}
          onChange={(e) => input(e.target.value)}
        />
      )}
      <button
        className="primary large"
        disabled={busy || !sample || sample.running || waiting}
        onClick={() =>
          g.launch ? start(url) : missingSober ? installSober() : help()
        }
      >
        {installingSober ? (
          <LoaderCircle className="spin" />
        ) : sample?.running ? (
          <Activity />
        ) : waiting ? (
          <LoaderCircle className="spin" />
        ) : g.launch ? (
          <Play fill="currentColor" />
        ) : (
          <ArrowUpRight />
        )}
        {installingSober
          ? t("Instalando Sober…", "Installing Sober…")
          : missingSober
            ? t("Instalar Sober", "Install Sober")
            : sample?.running
              ? t("Em execução", "Running")
              : waiting
                ? t("Iniciando…", "Starting…")
                : g.launch
                  ? t("Jogar agora", "Play now")
                  : g.name.includes("Sober")
                    ? t("Conhecer Sober", "About Sober")
                    : g.versions.length
                      ? t("Reparar instalação", "Repair installation")
                      : t("Baixar Roblox", "Get Roblox")}
      </button>
      {!games && (
        <button className="heroAlt" onClick={() => go(g.launch ? 1 : 7)}>
          {g.launch
            ? t("Abrir link", "Open link")
            : t("Diagnóstico", "Diagnostics")}
        </button>
      )}
    </div>
  );
}
function Home() {
  const { data, sample } = useApp();
  const { hardware: h, game: g, prefs: p } = data!;
  const matches =
    g.config?.status === "ok" && !diff(active(p).flags, g.config.flags).length;
  const confirmed =
    matches &&
    sample?.session?.loaded &&
    sample.session.revision === g.config?.revision;
  const session = sample?.session ?? sample?.history[0];
  return (
    <>
      <section className="hero">
        <div className="row">
          <span className={"dot " + (g.launch ? "green" : "amber")} />
          {message(g.status, t)}
        </div>
        <h2>Roblox</h2>
        <p>
          {g.versions[0] ??
            t(
              "Instale o Player para começar.",
              "Install the Player to get started.",
            )}
        </p>
        <Launch />
      </section>
      <div className="split">
        <section>
          <div className="between">
            <h3>{t("Perfil selecionado", "Selected profile")}</h3>
            <button
              className="icon"
              aria-label={t("Perfis", "Profiles")}
              onClick={() => go(5)}
            >
              <ChevronRight />
            </button>
          </div>
          <button className="profileLine" onClick={() => go(5)}>
            <span className="tile">
              <Layers />
            </span>
            <span>
              <b>{active(p).name}</b>
              <small>
                {confirmed
                  ? t("Lido pelo Player", "Read by Player")
                  : matches
                    ? t("Gravado nesta versão", "Written to this version")
                    : p.active === h.recommended
                      ? t("Recomendado para este PC", "Recommended for this PC")
                      : t("Recomendado", "Recommended") + " · " + h.recommended}
              </small>
            </span>
          </button>
          <button className="textBtn" onClick={() => go(3)}>
            {t("Revisar configuração", "Review configuration")} <ChevronRight />
          </button>
        </section>
        <section>
          <div className="between">
            <h3>{t("Recursos do PC", "System resources")}</h3>
            <button
              className="icon"
              aria-label="Hardware"
              onClick={() => go(6)}
            >
              <ChevronRight />
            </button>
          </div>
          <div className="stat">
            <Cpu />
            <span>{h.cpu || "CPU"}</span>
            <b>{percent(sample?.cpu)}</b>
          </div>
          <div className="stat">
            <MemoryStick />
            <span>{t("RAM disponível", "Available RAM")}</span>
            <b>
              {gb(sample?.available)} / {gb(h.ram)}
            </b>
          </div>
          <div className="meter">
            <i
              style={{
                width:
                  sample && h.ram
                    ? Math.min(100, (100 * sample.available) / h.ram) + "%"
                    : "0%",
              }}
            />
          </div>
        </section>
      </div>
      <div className="between sectionTitle">
        <h3>{t("Atividade recente", "Recent activity")}</h3>
        <button className="textBtn" onClick={() => go(2)}>
          {t("Desempenho", "Performance")} <ChevronRight />
        </button>
      </div>
      <div className="row muted">
        <Clock3 />
        {session
          ? (sample?.session
              ? t("Sessão atual", "Current session")
              : date(session.start)) +
            " · " +
            duration(session.duration)
          : t("Nenhuma sessão registrada.", "No recorded sessions.")}
      </div>
    </>
  );
}
function Games() {
  const g = useApp((s) => s.data!.game);
  return (
    <section className="stack">
      <h2>{g.name}</h2>
      <div className="row">
        <span className={"dot " + (g.launch ? "green" : "amber")} />
        {message(g.status, t)}
      </div>
      <p>
        {g.versions.join(" · ") ||
          t(
            "Nenhuma versão compatível detectada.",
            "No compatible versions detected.",
          )}
      </p>
      <Launch games />
      <p>
        {g.name.includes("Sober")
          ? t(
              "Sober via Flatpak é experimental. Sem suporte nativo do Roblox ou edição de flags.",
              "Flatpak Sober is experimental. No native Roblox support or flag editing.",
            )
          : t(
              "O Windows usa o manipulador registrado do Roblox. Links privados e parâmetros não são aceitos.",
              "Windows uses the registered Roblox handler. Private links and parameters are rejected.",
            )}
      </p>
      <div>
        {[
          ["FastFlags", g.writable],
          [t("Links públicos", "Public links"), g.links],
          [t("Inicialização", "Launch"), g.launch],
        ].map(([label, ok]) => (
          <div className="line" key={String(label)}>
            {label}
            {ok ? <Check /> : "—"}
          </div>
        ))}
      </div>
      <div className="row">
        <button onClick={help}>
          {t("Guia de instalação", "Installation guide")}
          <ArrowUpRight />
        </button>
        <button onClick={() => go(7)}>{t("Diagnóstico", "Diagnostics")}</button>
      </div>
    </section>
  );
}
function Shell() {
  const { data, page, error, notice, busy, sample } = useApp();
  useEffect(monitor, []);
  useEffect(() => {
    if (data && !busy) void setupSober(data.game);
  }, [data, busy]);
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => set({ notice: "" }), 6500);
      return () => clearTimeout(id);
    }
  }, [notice]);
  if (!data)
    return (
      <div className="splash">
        {error ? (
          <>
            <TriangleAlert />
            {error}
            <button onClick={reload}>{t("Tentar novamente", "Retry")}</button>
          </>
        ) : (
          <>
            <LoaderCircle className="spin" /> Nexstrap
          </>
        )}
      </div>
    );
  return (
    <>
      <aside>
        <div className="brand">
          <svg viewBox="0 0 128 128" aria-hidden>
            <path
              fill="currentColor"
              d="M8 104 30 24h21l28 43 12-43h29l-22 80H77L49 61 37 104Z"
            />
          </svg>
          Nexstrap
        </div>
        <nav>
          {icons.map((Icon, i) => (
            <button
              key={i}
              className={i === page ? "current" : ""}
              aria-current={i === page ? "page" : undefined}
              onClick={() => go(i)}
            >
              <Icon />
              {titles()[i]}
            </button>
          ))}
        </nav>
        <footer>
          <span className="dot green" />v{data.version} · {t("Local", "Local")}
        </footer>
      </aside>
      <main>
        <header>
          <h1>{titles()[page]}</h1>
          <div className="row muted">
            <span className={"dot " + (sample?.running ? "green" : "")} />
            {sample?.running
              ? t("Em jogo", "In game")
              : sample
                ? t("Jogo fechado", "Game idle")
                : "…"}
            <button
              className="icon"
              title={t("Atualizar", "Refresh")}
              aria-label={t("Atualizar", "Refresh")}
              disabled={busy}
              onClick={reload}
            >
              <RefreshCw className={busy ? "spin" : ""} />
            </button>
          </div>
        </header>
        {(notice || error) && (
          <div
            role={error ? "alert" : "status"}
            className={"toast " + (error ? "warn" : "")}
          >
            {error || notice}
            {error && page !== 9 && (
              <button onClick={() => go(9)}>
                {t("Ver soluções", "Find help")}
              </button>
            )}
            <button
              className="icon"
              aria-label={t("Fechar", "Close")}
              onClick={() => set({ error: "", notice: "" })}
            >
              <X />
            </button>
          </div>
        )}
        <div className="page" key={page}>
          <Suspense fallback={<LoaderCircle className="spin" />}>
            {page === 0 ? (
              <Home />
            ) : page === 1 ? (
              <Games />
            ) : [3, 4, 5].includes(page) ? (
              <Library />
            ) : page === 9 ? (
              <Problems />
            ) : (
              <System />
            )}
          </Suspense>
        </div>
      </main>
    </>
  );
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="splash">
        <button onClick={() => location.reload()}>
          {t("Reabrir interface", "Reload interface")}
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")!).render(
  <Boundary>
    <Shell />
  </Boundary>,
);

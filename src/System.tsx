import { type ReactNode } from "react";
import { Download, Undo2, Trash2, TriangleAlert } from "lucide-react";
import { useApp, t, go, save, download, change, discard, help } from "./store";
import {
  gb,
  mb,
  percent,
  date,
  duration,
  message,
  presets,
  type Prefs,
} from "./model";

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="line">
      <span>{label}</span>
      <b>{children}</b>
    </div>
  );
}
function Backups({ manage = false }: { manage?: boolean }) {
  const { data, sample, pending, busy } = useApp();
  const { backups, damaged, game } = data!;
  return (
    <section>
      <h3>Backups · {backups.length}/40</h3>
      {damaged > 0 && (
        <p className="warn">
          {damaged} · {message("damaged", t)}
        </p>
      )}
      {!backups.length && (
        <p>{t("Nenhuma cópia local.", "No local backups.")}</p>
      )}
      {backups.map((b) => (
        <div className="line" key={b.id}>
          <span>
            {date(b.time)}
            <small>
              {b.version} ·{" "}
              {b.valid
                ? b.before.slice(0, 10)
                : t("Arquivo corrompido isolado", "Corrupt file isolated")}
            </small>
          </span>
          {manage ? (
            <button
              onClick={() => {
                if (
                  confirm(
                    t(
                      "Remover a cópia permanentemente?",
                      "Permanently remove backup?",
                    ),
                  )
                )
                  void discard(b.id);
              }}
            >
              <Trash2 />
              {t("Remover", "Remove")}
            </button>
          ) : (
            <button
              disabled={
                !b.valid ||
                busy ||
                !sample ||
                sample.running ||
                !!pending ||
                !game.writable ||
                game.versions[0] !== b.version
              }
              onClick={() => {
                if (
                  confirm(
                    t(
                      "Restaurar o arquivo completo desta versão?",
                      "Restore the entire file for this version?",
                    ),
                  )
                )
                  void change("restore", undefined, b.id);
              }}
            >
              <Undo2 />
              {t("Restaurar", "Restore")}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
export default function System() {
  const { data, page, sample: s, points, busy, pending } = useApp();
  const { prefs: p, hardware: h, game: g, errors } = data!;
  const unavailable = t("Indisponível", "Unavailable");
  const cpu = t("Processador", "Processor"),
    memory = t("Memória", "Memory");
  if (page === 8)
    return (
      <div className="stack">
        <section>
          <Line label={t("Idioma", "Language")}>
            <select
              aria-label="Language"
              value={p.language}
              onChange={(e) =>
                save({ language: e.target.value as Prefs["language"] })
              }
            >
              <option value="pt">Português (Brasil)</option>
              <option value="en">English</option>
            </select>
          </Line>
          <Line label={t("Aparência", "Appearance")}>
            <select
              aria-label={t("Tema", "Theme")}
              value={p.light ? "light" : "dark"}
              onChange={(e) => save({ light: e.target.value === "light" })}
            >
              <option value="dark">{t("Grafite", "Graphite")}</option>
              <option value="light">{t("Claro", "Light")}</option>
            </select>
          </Line>
          <Line label={t("Após solicitar início", "After launch request")}>
            <select
              aria-label={t("Janela", "Window")}
              value={p.launch}
              onChange={(e) =>
                save({ launch: e.target.value as Prefs["launch"] })
              }
            >
              <option value="stay">{t("Manter aberto", "Stay open")}</option>
              <option value="minimize">{t("Minimizar", "Minimize")}</option>
              <option value="close">
                {t("Sair do Nexstrap", "Quit Nexstrap")}
              </option>
            </select>
          </Line>
          <label className="line">
            {t(
              "Registrar sessões enquanto aberto",
              "Record sessions while open",
            )}
            <input
              type="checkbox"
              checked={p.monitor}
              onChange={(e) => save({ monitor: e.target.checked })}
            />
          </label>
        </section>
        <p>
          {t(
            "Dados locais. Até 50 sessões. O monitor compara o início do log do Player com o arquivo de configuração. Sem envio de telemetria. Inicialização automática, bandeja e atualizações automáticas indisponíveis.",
            "Local data. Up to 50 sessions. Monitoring checks the Player log header against the settings file. No telemetry uploads. Autostart, tray and automatic updates unavailable.",
          )}
        </p>
        <Backups manage />
        <p>
          Nexstrap {data!.version} · {h.os}
        </p>
      </div>
    );
  if (page === 7)
    return (
      <div className="stack">
        <section>
          <h3>{g.name}</h3>
          <Line label={t("Instalação", "Installation")}>
            {message(g.status, t)}
          </Line>
          <Line label={t("Versões", "Versions")}>
            {g.versions.join(", ") || "—"}
          </Line>
          <Line label="roblox:">{g.protocol ? "OK" : unavailable}</Line>
          {s?.session && (
            <Line label={t("Leitura pelo Player", "Player read")}>
              {s.session.loaded && s.session.revision === g.config?.revision
                ? t("Confirmada no log", "Confirmed in log")
                : t("Não confirmada", "Unconfirmed")}
            </Line>
          )}
          <Line label="ClientAppSettings.json">
            {g.config ? message(g.config.status, t) : unavailable}
          </Line>
          {g.config?.status === "corrupt" && (
            <button
              disabled={busy || !s || s.running || !!pending}
              onClick={() => {
                if (
                  confirm(
                    t(
                      "Isolar o arquivo corrompido e criar um JSON vazio?",
                      "Quarantine corrupt file and create empty JSON?",
                    ),
                  )
                )
                  void change("repair");
              }}
            >
              {t("Recuperar configuração", "Recover configuration")}
            </button>
          )}
          <div className="row wrap mt-4">
            <button onClick={help}>
              {t("Instalação e reparo", "Install and repair")}
            </button>
            <button onClick={() => download("diagnostics")}>
              <Download />
              {t("Exportar diagnóstico", "Export diagnostics")}
            </button>
          </div>
        </section>
        <p>
          {t(
            "O JSON inclui hardware, versões, opções gerenciadas, erros e histórico local.",
            "JSON includes hardware, versions, managed settings, errors and local history.",
          )}
        </p>
        <Backups />
        <section>
          <h3>{t("Erros recentes", "Recent errors")}</h3>
          <p>
            {errors.map((k) => message(k, t)).join(" · ") ||
              t("Nenhum erro registrado.", "No errors recorded.")}
          </p>
          <button onClick={() => go(9)}>
            {t("Ver soluções", "Find help")}
          </button>
        </section>
      </div>
    );
  if (page === 6)
    return (
      <div className="stack">
        <section>
          <h3>{h.os}</h3>
          <Line label={cpu}>{h.cpu || unavailable}</Line>
          <Line label={t("Núcleos / threads", "Cores / threads")}>
            {h.cores ?? "—"} / {h.logical} · {h.mhz ? h.mhz + " MHz" : "—"}
          </Line>
          <Line label={memory}>
            {gb(h.ram)} · {gb(s?.available)} {t("livres", "free")}
          </Line>
          <Line label={t("Disco de dados", "Data disk")}>
            {h.disk
              ? h.disk[2] + " · " + gb(h.disk[1]) + " / " + gb(h.disk[0])
              : unavailable}
          </Line>
          <Line label="Nexstrap · RAM">{mb(s?.own_ram)}</Line>
        </section>
        <section>
          <h3>GPU</h3>
          {!h.gpus.length && <p>{unavailable}</p>}
          {h.gpus.map((a, i) => (
            <Line key={i} label={a.model}>
              {mb(a.vram)} VRAM · {gb(a.shared)}{" "}
              {t("compartilhável", "shareable")}
            </Line>
          ))}
          <p>
            {t(
              "Limites reportados pelo adaptador. A carga 3D aparece durante sessões compatíveis. Temperatura e FPS indisponíveis.",
              "Adapter-reported limits. 3D load is available during supported sessions. Temperatures and FPS unavailable.",
            )}
          </p>
        </section>
      </div>
    );
  const pressure = s && h.ram > 0 && s.available / h.ram < 0.15;
  const recent = s?.session ? [s.session, ...s.history] : (s?.history ?? []);
  return (
    <div className="stack">
      <section className="stack">
        <div className="between">
          <h3>
            {h.tier} · {h.recommended}
          </h3>
          <button
            className="primary"
            onClick={async () => {
              await save(
                { active: h.recommended },
                presets.find((a) => a.name === h.recommended),
              );
              go(3);
            }}
          >
            {t("Revisar perfil", "Review profile")}
          </button>
        </div>
        <p>
          {t("Estimativa com", "Estimate using")} {gb(h.ram)} RAM · {h.logical}{" "}
          threads ·{" "}
          {h.gpus.length
            ? mb(Math.max(...h.gpus.map((a) => a.vram))) + " VRAM"
            : t("GPU desconhecida", "Unknown GPU")}
          .{" "}
          {h.shared &&
            t(
              "Pouca VRAM dedicada. Uma GPU integrada também usa RAM do sistema.",
              "Low dedicated VRAM. Integrated graphics also use system RAM.",
            )}
        </p>
        {pressure && (
          <div className="row warn">
            <TriangleAlert />
            {t(
              "Menos de 15% de RAM livre. Feche apps ociosos.",
              "Under 15% RAM free. Close unused apps.",
            )}
          </div>
        )}
        {(s?.cpu ?? 0) > 90 && (
          <p className="warn">
            {t("Uso total da CPU acima de 90%.", "Total CPU usage above 90%.")}
          </p>
        )}
      </section>
      <section>
        <div className="between">
          <h3>CPU · {percent(s?.cpu)}</h3>
          <span>
            {gb(s?.available)} {t("livres", "free")}
          </span>
        </div>
        <div
          className="chart"
          role="img"
          aria-label={t("Amostras recentes de CPU", "Recent CPU samples")}
        >
          {points.map((v, i) => (
            <i key={i} style={{ height: percent(v.cpu ?? 0) }} />
          ))}
        </div>
        <div className="between">
          <small>
            {t(
              "CPU do sistema · até 40 amostras",
              "System CPU · up to 40 samples",
            )}
          </small>
          <small>
            {g.name} · CPU {percent(s?.game_cpu)} · GPU 3D{" "}
            {percent(s?.game_gpu)} · RAM {mb(s?.game_ram)} · VRAM{" "}
            {mb(s?.game_vram)}
          </small>
        </div>
      </section>
      <section>
        <h3>{t("Sessões observadas", "Observed sessions")}</h3>
        {!recent.length && (
          <p>
            {p.monitor
              ? t("Nenhuma sessão observada.", "No sessions observed.")
              : t("Registro desativado.", "Recording disabled.")}
          </p>
        )}
        {recent.map((a, i) => (
          <div key={i} className="line">
            <span>
              {a === s?.session ? t("Agora", "Now") : date(a.start)} ·{" "}
              {duration(a.duration)}
              <small>
                {t("Mín. livre", "Min free")} {gb(a.min_available)}{" "}
                {a.loaded &&
                  " · " +
                    t(
                      "Leitura confirmada pelo Player",
                      "Player read confirmed",
                    )}
                {a.revision &&
                  " · " + t("Arquivo", "File") + " " + a.revision.slice(0, 8)}
              </small>
            </span>
            <b>
              {t("Pico", "Peak")} · {mb(a.peak_ram)} / {percent(a.peak_cpu)} CPU
              / {percent(a.peak_gpu)} GPU{" "}
              {a.peak_vram != null && " / " + mb(a.peak_vram) + " VRAM"}
              {!!a.samples && (
                <small>
                  {t("Média", "Mean")} · {mb(a.avg_ram)} / {percent(a.avg_cpu)}{" "}
                  CPU / {percent(a.avg_gpu)} GPU
                </small>
              )}
            </b>
          </div>
        ))}
      </section>
    </div>
  );
}

// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  fireEvent,
  render,
  screen,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { set, get } from "./store";
import type { Snapshot } from "./model";
import Library from "./Library";
import System from "./System";
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const fixture = (): Snapshot => ({
  prefs: {
    language: "pt",
    active: "Balanced",
    launch: "stay",
    light: false,
    profiles: [],
    monitor: true,
  },
  game: {
    name: "Roblox",
    versions: [],
    status: "missing",
    launch: false,
    links: false,
    writable: false,
    protocol: false,
    config: null,
  },
  backups: [],
  errors: [],
  damaged: 0,
  version: "test",
  hardware: {
    cpu: "Fixture",
    ram: 8 * 2 ** 30,
    logical: 12,
    cores: 6,
    mhz: 0,
    gpus: [],
    os: "Test",
    disk: null,
    shared: true,
    recommended: "Performance",
    tier: "Low End",
  },
});
beforeEach(() => {
  set({
    data: fixture(),
    busy: false,
    notice: "",
    error: "",
    page: 3,
    draft: undefined,
    sample: {
      running: false,
      cpu: null,
      available: 0,
      game_ram: null,
      game_cpu: null,
      own_ram: null,
      session: null,
      history: [],
    },
  });
  vi.mocked(invoke).mockImplementation(async (key) =>
    key === "snapshot" ? get().data : undefined,
  );
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it("keeps writes unavailable while editing an offline draft", () => {
  render(<Library />);
  const button = screen.getByRole("button", {
    name: "Aplicar com backup",
  }) as HTMLButtonElement;
  expect(button.disabled).toBe(true);
  fireEvent.change(screen.getAllByRole("combobox")[1], {
    target: { value: "0" },
  });
  expect(get().draft?.flags.DFIntTextureQualityOverride).toBe(0);
  expect(invoke).not.toHaveBeenCalled();
});
it("requests a validated diff only after confirmation", async () => {
  const data = fixture();
  data.game = {
    ...data.game,
    writable: true,
    config: { revision: "token", other: 0, flags: {}, status: "ok" },
    versions: ["test"],
  };
  set({ data });
  render(<Library />);
  const button = screen.getByRole("button", { name: "Aplicar com backup" });
  const confirm = vi
    .spyOn(window, "confirm")
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(true);
  fireEvent.click(button);
  expect(invoke).not.toHaveBeenCalled();
  fireEvent.click(button);
  await waitFor(() => expect(get().busy).toBe(false));
  expect(invoke).toHaveBeenCalledWith(
    "change",
    expect.objectContaining({ revision: "token", version: "test" }),
  );
  confirm.mockRestore();
});
it("changes locale and invokes the preference bridge", async () => {
  set({ page: 8 });
  render(<System />);
  fireEvent.change(screen.getByLabelText("Language"), {
    target: { value: "en" },
  });
  await screen.findByText("Appearance");
  expect(invoke).toHaveBeenCalledWith(
    "preferences",
    expect.objectContaining({
      prefs: expect.objectContaining({ language: "en" }),
    }),
  );
});
it("filters an unknown flag and exposes no action for it", () => {
  set({ page: 4 });
  render(<Library />);
  fireEvent.change(screen.getByLabelText("Buscar"), {
    target: { value: "unknown" },
  });
  expect(screen.getByText("Sem resultados.")).toBeTruthy();
});

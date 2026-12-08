import { describe, expect, it, vi } from "vitest";
import { DomainEventBus } from "@/core/event-bus";
import { ModuleRegistry } from "@/core/module-registry";

describe("Core ModuleRegistry & DomainEventBus (Phase 0.3)", () => {
  it("filters enabled modules and aggregates BAST item providers", () => {
    const registry = new ModuleRegistry();
    const mockProvider = {
      itemType: "ga_asset",
      label: "GA Vehicle",
      searchAvailable: vi.fn(async () => []),
      reserveOrDeduct: vi.fn(async () => undefined),
      rollbackOnReject: vi.fn(async () => undefined),
    };

    registry.register({
      id: "itam",
      label: "IT Assets",
      navItems: [],
    });
    registry.register({
      id: "ga-assets",
      label: "General Affairs",
      navItems: [],
      bastProviders: [mockProvider],
    });

    const coreOnly = new Set(["itam"]);
    expect(registry.getEnabledModules(coreOnly)).toHaveLength(1);
    expect(registry.getBastProviders(coreOnly)).toHaveLength(0);

    const withGa = new Set(["itam", "ga-assets"]);
    expect(registry.getEnabledModules(withGa)).toHaveLength(2);
    expect(registry.getBastProvider("ga_asset", withGa)?.label).toBe("GA Vehicle");
  });

  it("dispatches typed domain events and supports unsubscription", async () => {
    const bus = new DomainEventBus();
    const received: string[] = [];

    const off = bus.on("bast.signed", (payload) => {
      received.push(payload.bastNumber);
    });

    await bus.emit("bast.signed", {
      entityId: "ent-db",
      bastId: "bast-1",
      bastNumber: "BAST/DB/HO/2612/0001",
    });
    expect(received).toEqual(["BAST/DB/HO/2612/0001"]);

    off();
    await bus.emit("bast.signed", {
      entityId: "ent-db",
      bastId: "bast-2",
      bastNumber: "BAST/DB/HO/2612/0002",
    });
    expect(received).toEqual(["BAST/DB/HO/2612/0001"]);
  });
});

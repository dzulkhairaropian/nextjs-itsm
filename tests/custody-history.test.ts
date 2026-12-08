import { describe, expect, it } from "vitest";
import { getPreviousAssetHolder } from "@/modules/itam/mock-assets";

describe("getPreviousAssetHolder", () => {
  it("extracts previous holder from Return event target '(from Name)'", () => {
    const prev = getPreviousAssetHolder({
      assignedUser: null,
      custodyHistory: [
        {
          id: "c-1",
          eventType: "Return",
          bastNumber: "BAST/DB/RET/2611/0003",
          actor: "Alex Pratama",
          target: "IT Storage Room A (from Budi Santoso)",
          date: "2026-11-30 16:00",
          notes: "Returned and wiped.",
        },
      ],
    });

    expect(prev).toEqual({
      name: "Budi Santoso",
      bastNumber: "BAST/DB/RET/2611/0003",
      date: "2026-11-30 16:00",
      eventType: "Return",
      notes: "Returned and wiped.",
    });
  });

  it("falls back to prior Handover target and skips current holder", () => {
    const prev = getPreviousAssetHolder({
      assignedUser: "Dina Kusuma",
      custodyHistory: [
        {
          id: "c-2",
          eventType: "Handover",
          bastNumber: "BAST/DB/HO/2612/0005",
          actor: "Admin",
          target: "Dina Kusuma (FAT)",
          date: "2026-12-07 10:00",
          notes: "Current holder.",
        },
        {
          id: "c-1",
          eventType: "Return",
          bastNumber: null,
          actor: "Admin",
          target: "IT Storage Room A (from Previous Holder)",
          date: "2026-11-01 09:00",
          notes: "Generic return.",
        },
        {
          id: "c-0",
          eventType: "Handover",
          bastNumber: "BAST/DB/HO/2601/0001",
          actor: "Admin",
          target: "Rina Oktaviani (IT)",
          date: "2026-01-10 09:00",
          notes: "Initial issue.",
        },
      ],
    });

    expect(prev?.name).toBe("Rina Oktaviani");
    expect(prev?.bastNumber).toBe("BAST/DB/HO/2601/0001");
  });

  it("returns null when only storage or current holder is present", () => {
    const prev = getPreviousAssetHolder({
      assignedUser: "Dina Kusuma",
      custodyHistory: [
        {
          id: "c-1",
          eventType: "Handover",
          bastNumber: "BAST/DB/HO/2612/0001",
          actor: "Admin",
          target: "Dina Kusuma (FAT)",
          date: "2026-12-07 10:00",
          notes: "First issue.",
        },
      ],
    });

    expect(prev).toBeNull();
  });
});

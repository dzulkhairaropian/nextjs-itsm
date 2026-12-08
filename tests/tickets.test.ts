import { describe, expect, it } from "vitest";

import { computeTicketSla, MOCK_SERVICE_TICKETS } from "@/modules/itsm/mock-tickets";
import {
  createTicketPure,
  getNextTicketCode,
  transitionTicketStatusPure,
} from "@/modules/itsm/ticket-store";

describe("Service Desk Tickets & SLA Engine", () => {
  it("generates atomic ticket codes and initializes tickets with priority SLA", () => {
    const nextCode = getNextTicketCode(MOCK_SERVICE_TICKETS, "DB");
    expect(nextCode).toMatch(/^TKT\/DB\/\d{4}\/\d{4}$/);

    const { created } = createTicketPure(
      MOCK_SERVICE_TICKETS,
      {
        subject: "VPN split tunnel failure",
        description: "Cannot reach ERP from home office.",
        ticketType: "INCIDENT",
        category: "Network & VPN",
        priorityCode: "P1_CRIT",
        entityCode: "DB",
        entityName: "PT Daya Buana",
        departmentCode: "FAT",
        departmentName: "Finance & Tax",
        requesterName: "Dina Kusuma",
        requesterEmail: "dina.kusuma@pt-db.local",
        requesterEmpNo: "EMP-DB-014",
      },
      "2026-12-08T00:00:00.000Z",
      "2026-12-08 07:00",
    );

    expect(created.status.code).toBe("NEW");
    expect(created.priority.ttoMinutes).toBe(15);
    expect(created.priority.ttrMinutes).toBe(240);
  });

  it("pauses SLA clock in PENDING status and excludes paused duration on resume", () => {
    const { nextTickets, created } = createTicketPure(
      [],
      {
        subject: "Laptop dock power issue",
        description: "Intermittent power delivery.",
        ticketType: "INCIDENT",
        category: "Hardware & Peripherals",
        priorityCode: "P2_HIGH", // 30m TTO / 480m TTR
        entityCode: "DB",
        entityName: "PT Daya Buana",
        departmentCode: "IT",
        departmentName: "IT",
        requesterName: "Bramasta",
        requesterEmail: "bramasta@pt-db.local",
        requesterEmpNo: "EMP-DB-021",
      },
      "2026-12-08T00:00:00.000Z",
      "2026-12-08 07:00",
    );

    // T+10m: Technician starts work (stamps firstResponseAtIso)
    const step1 = transitionTicketStatusPure(nextTickets, created.id, "IN_PROGRESS", {
      name: "Rafi Pratama",
      email: "rafi.pratama@pt-db.local",
      nowIso: "2026-12-08T00:10:00.000Z",
      timestampLabel: "2026-12-08 07:10",
    });
    expect(step1.ok).toBe(true);
    if (!step1.ok) return;
    expect(step1.updated.firstResponseAtIso).toBe("2026-12-08T00:10:00.000Z");

    // T+30m: Technician sets PENDING (SLA clock pauses)
    const step2 = transitionTicketStatusPure(
      step1.nextTickets,
      created.id,
      "PENDING",
      {
        name: "Rafi Pratama",
        email: "rafi.pratama@pt-db.local",
        nowIso: "2026-12-08T00:30:00.000Z",
        timestampLabel: "2026-12-08 07:30",
      },
    );
    expect(step2.ok).toBe(true);
    if (!step2.ok) return;
    expect(step2.updated.status.isPaused).toBe(true);

    // At T+120m (90m paused): active TTR elapsed must stay 30m!
    const pausedSla = computeTicketSla(
      step2.updated,
      Date.parse("2026-12-08T02:00:00.000Z"),
    );
    expect(pausedSla.slaState).toBe("Paused");
    expect(pausedSla.ttrElapsedMinutes).toBe(30);

    // T+120m: Resume to IN_PROGRESS -> accumulates 90m paused
    const step3 = transitionTicketStatusPure(
      step2.nextTickets,
      created.id,
      "IN_PROGRESS",
      {
        name: "Rafi Pratama",
        email: "rafi.pratama@pt-db.local",
        nowIso: "2026-12-08T02:00:00.000Z",
        timestampLabel: "2026-12-08 09:00",
      },
    );
    expect(step3.ok).toBe(true);
    if (!step3.ok) return;
    expect(step3.updated.totalPausedMinutes).toBe(90);
    expect(step3.updated.slaPausedAtIso).toBeNull();

    // T+150m: Resolve ticket -> total gross 150m - 90m paused = 60m net TTR!
    const step4 = transitionTicketStatusPure(
      step3.nextTickets,
      created.id,
      "RESOLVED",
      {
        name: "Rafi Pratama",
        email: "rafi.pratama@pt-db.local",
        nowIso: "2026-12-08T02:30:00.000Z",
        timestampLabel: "2026-12-08 09:30",
      },
    );
    expect(step4.ok).toBe(true);
    if (!step4.ok) return;
    const finalSla = computeTicketSla(step4.updated);
    expect(finalSla.ttrElapsedMinutes).toBe(60);
    expect(finalSla.slaState).toBe("Met");
  });
});

"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRightIcon,
  FileCheck2Icon,
  FlameIcon,
  MinusIcon,
  PenToolIcon,
} from "lucide-react";

import { useTenantHref } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AssetStatusBadge } from "@/modules/itam/components/asset-badges";
import { ASSET_STATUS_MAP } from "@/modules/itam/mock-assets";
import { RECENT_CHECKOUTS } from "./fleet-mock-data";

const PENDING_BAST_QUEUE = [
  {
    code: "BAST/DB/HO/2612/0001",
    company: "DB",
    recipient: "Dina Kusuma",
    summary: "1 Notebook, 2 Consumables",
    status: "Pending Signature",
  },
  {
    code: "BAST/DB/RET/2612/0002",
    company: "DB",
    recipient: "IT Storage Room A",
    summary: "1 ThinkPad X1 Return",
    status: "Pending Signature",
  },
  {
    code: "BAST/ABC/HO/2612/0004",
    company: "ABC",
    recipient: "Nadia Permata",
    summary: "2 Monitors, 1 Dock",
    status: "Signed",
  },
  {
    code: "BAST/DEF/CON/2612/0003",
    company: "DEF",
    recipient: "Rizky Darmawan",
    summary: "5 Wireless Mice, 3 Hubs",
    status: "Signed",
  },
] as const;

const OPEN_TICKET_QUEUE = [
  {
    code: "TKT/DB/2612/0001",
    subject: "Onboarding Kit (FAT Dept)",
    priority: "Medium",
    sla: "4h 20m left",
  },
  {
    code: "TKT/ABC/2612/0014",
    subject: "Core Switch Port Flapping",
    priority: "Critical",
    sla: "42m left",
  },
  {
    code: "TKT/DB/2612/0004",
    subject: "Display flickering on Vivobook Pro 14",
    priority: "High",
    sla: "Paused (Vendor)",
  },
  {
    code: "TKT/DEF/2612/0009",
    subject: "Warehouse Printer Jamming",
    priority: "Medium",
    sla: "3h 10m left",
  },
] as const;

export function WorkspaceOperationsQueueCard() {
  const [tab, setTab] = useState<"bast" | "tickets" | "checkouts">("bast");
  const tenantHref = useTenantHref();

  return (
    <Card className="min-w-0 lg:col-span-7">
      <CardHeader>
        <CardTitle>Action Queue</CardTitle>
        <CardDescription>
          BAST handovers awaiting confirmation, active SLA tickets, and recent
          checkouts
        </CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" asChild>
            <Link href={tenantHref("/assets")}>
              Browse Assets
              <ArrowUpRightIcon data-icon="inline-end" />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <Tabs
          value={tab}
          onValueChange={(next) =>
            setTab(next as "bast" | "tickets" | "checkouts")
          }
          className="flex flex-col gap-4"
        >
          <TabsList className="flex flex-wrap">
            <TabsTrigger value="bast">
              BAST Handovers ({PENDING_BAST_QUEUE.length})
            </TabsTrigger>
            <TabsTrigger value="tickets">
              Service Tickets ({OPEN_TICKET_QUEUE.length})
            </TabsTrigger>
            <TabsTrigger value="checkouts">
              Recent Checkouts ({RECENT_CHECKOUTS.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="bast">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs font-medium">Document</TableHead>
                  <TableHead className="text-xs font-medium">
                    Recipient
                  </TableHead>
                  <TableHead className="text-xs font-medium">Items</TableHead>
                  <TableHead className="text-xs font-medium">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {PENDING_BAST_QUEUE.map((row) => (
                  <TableRow key={row.code}>
                    <TableCell className="font-mono text-[13px] font-medium tabular-nums">
                      {row.code}
                    </TableCell>
                    <TableCell className="text-[13px]">
                      {row.recipient}
                    </TableCell>
                    <TableCell className="text-[13px] text-muted-foreground">
                      {row.summary}
                    </TableCell>
                    <TableCell>
                      {row.status === "Signed" ? (
                        <Badge
                          variant="outline"
                          className="border-(--status-emerald-border) bg-(--status-emerald-bg) text-(--status-emerald-fg)"
                        >
                          <FileCheck2Icon data-icon="inline-start" />
                          Signed
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)"
                        >
                          <PenToolIcon data-icon="inline-start" />
                          Pending
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="tickets">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs font-medium">Ticket</TableHead>
                  <TableHead className="text-xs font-medium">Subject</TableHead>
                  <TableHead className="text-xs font-medium">Priority</TableHead>
                  <TableHead className="text-xs font-medium">SLA</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {OPEN_TICKET_QUEUE.map((row) => (
                  <TableRow key={row.code}>
                    <TableCell className="font-mono text-[13px] font-medium tabular-nums">
                      {row.code}
                    </TableCell>
                    <TableCell className="text-[13px]">{row.subject}</TableCell>
                    <TableCell>
                      {row.priority === "Critical" ? (
                        <Badge
                          variant="outline"
                          className="border-(--status-rose-border) bg-(--status-rose-bg) text-(--status-rose-fg)"
                        >
                          <FlameIcon data-icon="inline-start" />
                          Critical
                        </Badge>
                      ) : row.priority === "High" ? (
                        <Badge
                          variant="outline"
                          className="border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)"
                        >
                          <MinusIcon data-icon="inline-start" />
                          High
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-(--status-sky-border) bg-(--status-sky-bg) text-(--status-sky-fg)"
                        >
                          <MinusIcon data-icon="inline-start" />
                          Medium
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                      {row.sla}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="checkouts">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs font-medium">Asset</TableHead>
                  <TableHead className="text-xs font-medium">Model</TableHead>
                  <TableHead className="text-xs font-medium">Status</TableHead>
                  <TableHead className="text-xs font-medium">User</TableHead>
                  <TableHead className="text-xs font-medium">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {RECENT_CHECKOUTS.map((row) => (
                  <TableRow key={row.assetTag}>
                    <TableCell className="font-mono text-[13px] font-medium tabular-nums">
                      {row.assetTag}
                    </TableCell>
                    <TableCell className="text-[13px] text-muted-foreground">
                      {row.brand} {row.model}
                    </TableCell>
                    <TableCell>
                      <AssetStatusBadge status={ASSET_STATUS_MAP.DEPLOYED} />
                    </TableCell>
                    <TableCell className="text-[13px]">{row.user}</TableCell>
                    <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                      {row.date}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

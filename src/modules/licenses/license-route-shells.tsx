"use client";

import Link from "next/link";
import { ArrowLeftIcon, KeyRoundIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useLicenseById } from "@/modules/licenses/license-store";
import { LicenseDetailView } from "./license-detail-view";
import { LicenseForm } from "./license-form";

function LicenseMissingState({ id }: { id: string }) {
  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader className="items-center text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-(--pastel-blush) text-foreground">
          <KeyRoundIcon className="size-5" />
        </span>
        <CardTitle className="pt-2">License pool not found</CardTitle>
        <CardDescription>
          No license matching <code className="font-mono">{id}</code> exists in
          the store.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center">
        <Button asChild>
          <Link href="/licenses">
            <ArrowLeftIcon data-icon="inline-start" />
            Back to Licenses
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export function LicenseDetailRouteShell({ id }: { id: string }) {
  const lic = useLicenseById(id);
  if (!lic) return <LicenseMissingState id={id} />;
  return <LicenseDetailView license={lic} />;
}

export function LicenseEditRouteShell({ id }: { id: string }) {
  const lic = useLicenseById(id);
  if (!lic) return <LicenseMissingState id={id} />;
  return <LicenseForm key={lic.id} mode="edit" editItem={lic} />;
}

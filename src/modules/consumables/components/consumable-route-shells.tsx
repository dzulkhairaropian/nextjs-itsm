"use client";

import Link from "next/link";
import { ArrowLeftIcon, PackageIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useConsumableById } from "@/modules/consumables/consumable-store";
import { ConsumableDetailView } from "./consumable-detail-view";
import { ConsumableForm } from "./consumable-form";

function ConsumableMissingState({ id }: { id: string }) {
  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader className="items-center text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-(--pastel-blush) text-foreground">
          <PackageIcon className="size-5" />
        </span>
        <CardTitle className="pt-2">Consumable SKU not found</CardTitle>
        <CardDescription>
          No consumable matching <code className="font-mono">{id}</code> exists
          in the inventory store.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center">
        <Button asChild>
          <Link href="/consumables">
            <ArrowLeftIcon data-icon="inline-start" />
            Back to Consumables
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export function ConsumableDetailRouteShell({ id }: { id: string }) {
  const item = useConsumableById(id);
  if (!item) {
    return <ConsumableMissingState id={id} />;
  }
  return <ConsumableDetailView item={item} />;
}

export function ConsumableEditRouteShell({ id }: { id: string }) {
  const item = useConsumableById(id);
  if (!item) {
    return <ConsumableMissingState id={id} />;
  }
  return <ConsumableForm key={item.id} mode="edit" editItem={item} />;
}

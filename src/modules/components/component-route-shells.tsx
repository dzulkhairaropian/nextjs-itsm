"use client";

import Link from "next/link";
import { ArrowLeftIcon, CpuIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useComponentById } from "@/modules/components/component-store";
import { ComponentDetailView } from "./component-detail-view";
import { ComponentForm } from "./component-form";

function ComponentMissingState({ id }: { id: string }) {
  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader className="items-center text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-(--pastel-blush) text-foreground">
          <CpuIcon className="size-5" />
        </span>
        <CardTitle className="pt-2">Component not found</CardTitle>
        <CardDescription>
          No component matching <code className="font-mono">{id}</code> exists
          in the store.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center">
        <Button asChild>
          <Link href="/components">
            <ArrowLeftIcon data-icon="inline-start" />
            Back to Components
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export function ComponentDetailRouteShell({ id }: { id: string }) {
  const item = useComponentById(id);
  if (!item) return <ComponentMissingState id={id} />;
  return <ComponentDetailView item={item} />;
}

export function ComponentEditRouteShell({ id }: { id: string }) {
  const item = useComponentById(id);
  if (!item) return <ComponentMissingState id={id} />;
  return <ComponentForm key={item.id} mode="edit" editItem={item} />;
}

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DynamicIcon } from "./dynamic-icon";

export function EmptyResourceState({
  title,
  id,
  storeLabel,
  backHref,
  backLabel,
  icon = "box",
}: {
  title: string;
  id: string;
  storeLabel: string;
  backHref: string;
  backLabel: string;
  icon?: string;
}) {
  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader className="items-center text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-(--pastel-blush) text-foreground">
          <DynamicIcon name={icon} className="size-5" />
        </span>
        <CardTitle className="pt-2">{title}</CardTitle>
        <CardDescription>
          No record matching <code className="font-mono">{id}</code> exists in
          the current {storeLabel}.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center">
        <Button asChild>
          <Link href={backHref}>
            <ArrowLeftIcon data-icon="inline-start" />
            {backLabel}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

"use client";

import { useState } from "react";
import {
  ChevronDownIcon,
  DownloadIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";

export function ExportMenuButton({
  label = "Export",
  onExportCsv,
  onExportXlsx,
  disabled = false,
  size = "sm",
}: {
  label?: string;
  onExportCsv: () => void;
  onExportXlsx: () => Promise<void> | void;
  disabled?: boolean;
  size?: "default" | "sm";
}) {
  const [exportingXlsx, setExportingXlsx] = useState(false);

  async function handleXlsx() {
    setExportingXlsx(true);
    try {
      await onExportXlsx();
    } finally {
      setExportingXlsx(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size={size} disabled={disabled || exportingXlsx}>
          {exportingXlsx ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <DownloadIcon data-icon="inline-start" />
          )}
          {exportingXlsx ? "Exporting..." : label}
          <ChevronDownIcon data-icon="inline-end" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Formula-Safe Export
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={() => void handleXlsx()}>
            <FileSpreadsheetIcon />
            <div className="flex flex-col">
              <span className="text-xs font-medium">Excel Workbook (.xlsx)</span>
              <span className="text-[11px] text-muted-foreground">
                Text-locked codes (@) & auto-filter
              </span>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onExportCsv}>
            <FileTextIcon />
            <div className="flex flex-col">
              <span className="text-xs font-medium">CSV Spreadsheet (.csv)</span>
              <span className="text-[11px] text-muted-foreground">
                UTF-8 BOM & formula-neutralized
              </span>
            </div>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

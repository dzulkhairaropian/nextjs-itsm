import type { Metadata } from "next";

import { AppearanceSettingsView } from "@/components/settings/appearance-settings-view";

export const metadata: Metadata = {
  title: "Appearance & Branding | ITSM & ITAM Platform",
  description:
    "Configure application identity, pastel color presets, typography, and corner geometry.",
};

export default function AppearanceSettingsPage() {
  return <AppearanceSettingsView />;
}

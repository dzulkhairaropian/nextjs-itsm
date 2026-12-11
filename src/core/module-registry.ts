import type { DbTransaction } from "@/db";

export interface NavItemDef {
  group: "overview" | "itam" | "service_desk" | "master" | "admin";
  label: string;
  href: string;
  icon: string;
  requiredPermission: string;
}

export interface handoverSelectableItem {
  id: string;
  itemType: string;
  code: string;
  name: string;
  availableQty: number;
  unit: string;
}

export interface handoverItemProvider {
  itemType: string;
  label: string;
  searchAvailable: (
    tx: DbTransaction,
    entityId: string,
    query: string,
  ) => Promise<handoverSelectableItem[]>;
  reserveOrDeduct: (
    tx: DbTransaction,
    itemId: string,
    qty: number,
    targetUserId: string,
  ) => Promise<void>;
  rollbackOnReject: (
    tx: DbTransaction,
    itemId: string,
    qty: number,
  ) => Promise<void>;
}

export interface AppModuleDefinition {
  id: string;
  label: string;
  navItems: NavItemDef[];
  handoverProviders?: handoverItemProvider[];
}

export class ModuleRegistry {
  private modules = new Map<string, AppModuleDefinition>();

  register(def: AppModuleDefinition): void {
    this.modules.set(def.id, def);
  }

  unregister(moduleId: string): void {
    this.modules.delete(moduleId);
  }

  getModule(moduleId: string): AppModuleDefinition | undefined {
    return this.modules.get(moduleId);
  }

  getEnabledModules(enabledSet?: Set<string>): AppModuleDefinition[] {
    const all = Array.from(this.modules.values());
    if (!enabledSet || enabledSet.size === 0) {
      return all;
    }
    return all.filter((mod) => enabledSet.has(mod.id));
  }

  gethandoverProviders(enabledSet?: Set<string>): handoverItemProvider[] {
    return this.getEnabledModules(enabledSet).flatMap(
      (mod) => mod.handoverProviders ?? [],
    );
  }

  gethandoverProvider(
    itemType: string,
    enabledSet?: Set<string>,
  ): handoverItemProvider | undefined {
    return this.gethandoverProviders(enabledSet).find(
      (provider) => provider.itemType === itemType,
    );
  }
}

export const appModuleRegistry = new ModuleRegistry();

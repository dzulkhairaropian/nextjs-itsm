import type { DbTransaction } from "@/db";

export interface NavItemDef {
  group: "overview" | "itam" | "service_desk" | "master" | "admin";
  label: string;
  href: string;
  icon: string;
  requiredPermission: string;
}

export interface BastSelectableItem {
  id: string;
  itemType: string;
  code: string;
  name: string;
  availableQty: number;
  unit: string;
}

export interface BastItemProvider {
  itemType: string;
  label: string;
  searchAvailable: (
    tx: DbTransaction,
    entityId: string,
    query: string,
  ) => Promise<BastSelectableItem[]>;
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
  bastProviders?: BastItemProvider[];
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

  getBastProviders(enabledSet?: Set<string>): BastItemProvider[] {
    return this.getEnabledModules(enabledSet).flatMap(
      (mod) => mod.bastProviders ?? [],
    );
  }

  getBastProvider(
    itemType: string,
    enabledSet?: Set<string>,
  ): BastItemProvider | undefined {
    return this.getBastProviders(enabledSet).find(
      (provider) => provider.itemType === itemType,
    );
  }
}

export const appModuleRegistry = new ModuleRegistry();

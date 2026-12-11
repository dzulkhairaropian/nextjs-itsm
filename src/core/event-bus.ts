export interface DomainEventMap {
  "asset.created": {
    entityId: string;
    assetIds: string[];
    assetTags: string[];
    count: number;
  };
  "asset.checked_out": {
    entityId: string;
    assetId: string;
    assetTag: string;
    recipientUserId: string;
    handoverId?: string;
  };
  "asset.checked_in": {
    entityId: string;
    assetId: string;
    assetTag: string;
    handoverId?: string;
  };
  "handover.issued": {
    entityId: string;
    handoverId: string;
    handoverNumber: string;
    receivedById: string;
  };
  "handover.signed": {
    entityId: string;
    handoverId: string;
    handoverNumber: string;
    ticketId?: string | null;
  };
  "handover.rejected": {
    entityId: string;
    handoverId: string;
    handoverNumber: string;
    reason: string;
  };
  "ticket.created": {
    entityId: string;
    ticketId: string;
    ticketCode: string;
    priorityCode: string;
  };
  "ticket.resolved": {
    entityId: string;
    ticketId: string;
    ticketCode: string;
  };
  "stock_count.completed": {
    entityId: string;
    stockCountId: string;
    countNumber: string;
    discrepancyCount: number;
  };
  "consumable.low_stock": {
    entityId: string;
    consumableId: string;
    code: string;
    qtyRemaining: number;
    minAmt: number;
  };
}

export type DomainEventName = keyof DomainEventMap;
export type DomainEventHandler<K extends DomainEventName> = (
  payload: DomainEventMap[K],
) => Promise<void> | void;

export class DomainEventBus {
  private listeners = new Map<
    DomainEventName,
    Set<DomainEventHandler<never>>
  >();

  on<K extends DomainEventName>(
    event: K,
    handler: DomainEventHandler<K>,
  ): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as DomainEventHandler<never>);
    return () => {
      set?.delete(handler as DomainEventHandler<never>);
    };
  }

  async emit<K extends DomainEventName>(
    event: K,
    payload: DomainEventMap[K],
  ): Promise<void> {
    const handlers = this.listeners.get(event);
    if (!handlers || handlers.size === 0) return;

    for (const handler of handlers) {
      await (handler as DomainEventHandler<K>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const domainEventBus = new DomainEventBus();

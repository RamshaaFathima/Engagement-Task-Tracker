import { Prisma } from "@prisma/client";

export interface LogActivityInput {
  tx: Prisma.TransactionClient;
  userId?: string;
  actionType: string;
  entityType: string;
  entityId?: string;
  description: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export async function logActivity(input: LogActivityInput): Promise<void> {
  await input.tx.activityLog.create({
    data: {
      user_id: input.userId ?? null,
      action_type: input.actionType,
      entity_type: input.entityType,
      entity_id: input.entityId ?? null,
      description: input.description,
      metadata: input.metadata as Prisma.InputJsonValue | undefined,
      ip_address: input.ipAddress ?? null,
      user_agent: input.userAgent ?? null,
    },
  });
}

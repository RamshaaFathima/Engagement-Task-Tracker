import { Prisma } from "@prisma/client";
type InputJson = Prisma.InputJsonValue;
import { logActivity } from "./activity-logger";

// Local enum constant — mirrors the Prisma schema enum
// (also used for runtime comparisons so the string value must match the DB enum)
export type EntityType = "TASK" | "SUBTASK";

const MAX_STORED_VERSIONS = 50;

export async function snapshotBeforeEdit(
  tx: Prisma.TransactionClient,
  entityType: EntityType,
  entityId: string,
  currentData: Record<string, unknown>,
  changedBy: string,
  changeSummary?: string
): Promise<void> {
  const latest = await tx.taskVersionHistory.findFirst({
    where: { entity_type: entityType, entity_id: entityId },
    orderBy: { version_number: "desc" },
    select: { version_number: true },
  });

  const nextVersion = (latest?.version_number ?? 0) + 1;

  await tx.taskVersionHistory.create({
    data: {
      entity_type: entityType,
      entity_id: entityId,
      version_number: nextVersion,
      previous_data: currentData as InputJson,
      change_summary: changeSummary ?? null,
      changed_by: changedBy,
    },
  });

  // Prune old versions beyond MAX_STORED_VERSIONS
  const toDelete = await tx.taskVersionHistory.findMany({
    where: { entity_type: entityType, entity_id: entityId },
    orderBy: { version_number: "desc" },
    skip: MAX_STORED_VERSIONS,
    select: { id: true },
  });

  if (toDelete.length > 0) {
    await tx.taskVersionHistory.deleteMany({
      where: { id: { in: toDelete.map((r: { id: string }) => r.id) } },
    });
  }
}

export async function restoreVersion(
  tx: Prisma.TransactionClient,
  entityType: EntityType,
  entityId: string,
  versionId: string,
  restoredBy: string
): Promise<void> {
  const version = await tx.taskVersionHistory.findUniqueOrThrow({
    where: { id: versionId },
  });

  if (version.entity_id !== entityId || version.entity_type !== entityType) {
    throw new Error("Version entity mismatch");
  }

  const previousData = version.previous_data as Record<string, unknown>;

  if (entityType === "TASK") {
    const current = await tx.task.findUniqueOrThrow({
      where: { id: entityId },
    });

    await snapshotBeforeEdit(
      tx,
      "TASK",
      entityId,
      current as unknown as Record<string, unknown>,
      restoredBy,
      `Restored to version ${version.version_number}`
    );

    const { id: _id, created_at: _ca, updated_at: _ua, ...restoreData } = previousData;

    await tx.task.update({
      where: { id: entityId },
      data: {
        title: restoreData.title as string,
        description: (restoreData.description as string | null) ?? null,
        status: restoreData.status as "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "ON_HOLD",
        priority: restoreData.priority as "LOW" | "MEDIUM" | "HIGH" | "URGENT",
        due_date: restoreData.due_date ? new Date(restoreData.due_date as string) : null,
        assigned_to: (restoreData.assigned_to as string | null) ?? null,
        scheduled_time: restoreData.scheduled_time ? new Date(restoreData.scheduled_time as string) : null,
        reminder_minutes: (restoreData.reminder_minutes as number | null) ?? null,
        updated_by: restoredBy,
      },
    });
  } else {
    const current = await tx.subtask.findUniqueOrThrow({
      where: { id: entityId },
    });

    await snapshotBeforeEdit(
      tx,
      "SUBTASK",
      entityId,
      current as unknown as Record<string, unknown>,
      restoredBy,
      `Restored to version ${version.version_number}`
    );

    const { id: _id, created_at: _ca, updated_at: _ua, ...restoreData } = previousData;

    await tx.subtask.update({
      where: { id: entityId },
      data: {
        title: restoreData.title as string,
        description: (restoreData.description as string | null) ?? null,
        status: restoreData.status as "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "ON_HOLD",
        due_date: restoreData.due_date ? new Date(restoreData.due_date as string) : null,
        updated_by: restoredBy,
      },
    });
  }

  await logActivity({
    tx,
    userId: restoredBy,
    actionType: "VERSION_RESTORED",
    entityType: entityType === "TASK" ? "TASK" : "SUBTASK",
    entityId,
    description: `Version ${version.version_number} restored`,
    metadata: { versionId, version_number: version.version_number },
  });
}

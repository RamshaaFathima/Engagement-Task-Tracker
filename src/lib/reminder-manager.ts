import { Prisma } from "@prisma/client";

export function computeRemindAt(scheduledTime: Date, minutes: number): Date {
  return new Date(scheduledTime.getTime() - minutes * 60 * 1000);
}

export async function cancelTaskReminders(
  tx: Prisma.TransactionClient,
  taskId: string
): Promise<void> {
  await tx.taskReminder.updateMany({
    where: { task_id: taskId, status: "PENDING" },
    data: { status: "CANCELLED" },
  });
}

export async function createTaskReminder(
  tx: Prisma.TransactionClient,
  taskId: string,
  userId: string,
  scheduledTime: Date,
  minutes: number
): Promise<void> {
  const remindAt = computeRemindAt(scheduledTime, minutes);
  await tx.taskReminder.create({
    data: {
      task_id: taskId,
      user_id: userId,
      remind_at: remindAt,
      reminder_minutes: minutes,
      status: "PENDING",
    },
  });
}

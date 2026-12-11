import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendWhatsApp } from "@/lib/whatsapp";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();

  const dueReminders = await prisma.taskReminder.findMany({
    where: {
      status: "PENDING",
      remind_at: { lte: now },
    },
    include: {
      task: {
        select: {
          title: true,
          due_date: true,
          scheduled_time: true,
          heading: { select: { title: true } },
        },
      },
      user: {
        select: {
          phone_number: true,
          phone_verified: true,
          notifications_enabled: true,
        },
      },
    },
  });

  if (dueReminders.length === 0) {
    return NextResponse.json({ processed: 0 });
  }

  let processed = 0;

  for (const reminder of dueReminders) {
    const { user, task } = reminder;

    if (!user.phone_verified || !user.notifications_enabled || !user.phone_number) {
      await prisma.taskReminder.update({
        where: { id: reminder.id },
        data: { status: "CANCELLED" },
      });
      continue;
    }

    try {
      const scheduledStr = task.scheduled_time
        ? new Date(task.scheduled_time).toLocaleString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })
        : null;

      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? ""
      const lines = [
        `⏰ Reminder: "${task.title}"`,
        `Section: ${task.heading.title}`,
        ...(scheduledStr ? [`Scheduled: ${scheduledStr}`] : []),
        ...(appUrl ? [`\nOpen: ${appUrl}/tasks`] : []),
      ]

      await sendWhatsApp(user.phone_number, lines.join("\n"));

      await prisma.taskReminder.update({
        where: { id: reminder.id },
        data: { status: "SENT", sent_at: now },
      });
      processed++;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      await prisma.taskReminder.update({
        where: { id: reminder.id },
        data: { status: "FAILED", error_message: message },
      });
    }
  }

  return NextResponse.json({ processed });
}

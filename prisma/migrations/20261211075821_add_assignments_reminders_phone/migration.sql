-- CreateEnum
CREATE TYPE "ReminderOffset" AS ENUM ('FIFTEEN_MIN', 'THIRTY_MIN', 'AT_9AM');

-- CreateEnum
CREATE TYPE "ReminderStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'CANCELLED');

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "assigned_to" UUID,
ADD COLUMN     "reminder_offset" "ReminderOffset",
ADD COLUMN     "scheduled_time" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "notifications_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "phone_number" VARCHAR(20),
ADD COLUMN     "phone_verification_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "phone_verification_code" VARCHAR(10),
ADD COLUMN     "phone_verification_expires_at" TIMESTAMP(3),
ADD COLUMN     "phone_verification_window" TIMESTAMP(3),
ADD COLUMN     "phone_verified" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "task_reminders" (
    "id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "remind_at" TIMESTAMP(3) NOT NULL,
    "offset_type" "ReminderOffset" NOT NULL,
    "status" "ReminderStatus" NOT NULL DEFAULT 'PENDING',
    "sent_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "task_reminders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "task_reminders_status_remind_at_idx" ON "task_reminders"("status", "remind_at");

-- CreateIndex
CREATE INDEX "task_reminders_task_id_idx" ON "task_reminders"("task_id");

-- CreateIndex
CREATE INDEX "tasks_assigned_to_idx" ON "tasks"("assigned_to");

-- CreateIndex
CREATE INDEX "tasks_scheduled_time_idx" ON "tasks"("scheduled_time");

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assigned_to_fkey" FOREIGN KEY ("assigned_to") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_reminders" ADD CONSTRAINT "task_reminders_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_reminders" ADD CONSTRAINT "task_reminders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "task_reminders" ADD COLUMN     "reminder_minutes" INTEGER,
ALTER COLUMN "offset_type" DROP NOT NULL;

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "reminder_minutes" INTEGER;

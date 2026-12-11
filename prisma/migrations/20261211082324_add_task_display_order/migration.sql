-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "display_order" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "tasks_heading_id_display_order_idx" ON "tasks"("heading_id", "display_order");

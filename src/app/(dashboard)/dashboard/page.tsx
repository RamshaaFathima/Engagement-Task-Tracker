import { Metadata } from "next";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Users,
  CheckSquare,
  Clock,
  AlertCircle,
  TrendingUp,
  Bookmark,
  Plus,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { formatRelative, isOverdue } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard — Wedding Tracker",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role === "SUPERADMIN") {
    return <SuperadminDashboard user={user} />;
  }
  return <AdminDashboard user={user} />;
}

async function SuperadminDashboard({ user }: { user: { id: string; full_name: string } }) {
  const [
    totalAdmins,
    activeAdmins,
    totalHeadings,
    totalTasks,
    totalSubtasks,
    completedTasks,
    inProgressTasks,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "ADMIN" } }),
    prisma.user.count({ where: { role: "ADMIN", is_active: true } }),
    prisma.heading.count({ where: { is_archived: false } }),
    prisma.task.count({ where: { is_archived: false } }),
    prisma.subtask.count({ where: { is_archived: false } }),
    prisma.task.count({ where: { status: "COMPLETED", is_archived: false } }),
    prisma.task.count({ where: { status: "IN_PROGRESS", is_archived: false } }),
    prisma.activityLog.findMany({
      take: 8,
      orderBy: { created_at: "desc" },
      include: { user: { select: { full_name: true, username: true, role: true } } },
    }),
  ]);

  const overdueTasks = await prisma.task.count({
    where: {
      is_archived: false,
      status: { not: "COMPLETED" },
      due_date: { lt: new Date() },
    },
  });

  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const stats = [
    { label: "Total Admins", value: totalAdmins, sub: `${activeAdmins} active`, icon: Users, href: "/users" },
    { label: "Headings", value: totalHeadings, icon: Bookmark, href: "/headings" },
    { label: "Total Tasks", value: totalTasks, sub: `${completedTasks} completed`, icon: CheckSquare, href: "/tasks" },
    { label: "Overdue", value: overdueTasks, icon: AlertCircle, href: "/tasks", urgent: overdueTasks > 0 },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={`Welcome back, ${user.full_name.split(" ")[0]}`}
        description="Here's what's happening with your wedding planning."
        action={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link href="/headings">
                <Bookmark className="h-4 w-4" />
                <span className="hidden sm:inline">New Heading</span>
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/users">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Add Admin</span>
              </Link>
            </Button>
          </div>
        }
      />

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className={`hover:shadow-md transition-shadow cursor-pointer ${stat.urgent ? "border-red-200" : ""}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-grey">{stat.label}</p>
                  <stat.icon className={`h-4 w-4 ${stat.urgent ? "text-red-500" : "text-rose-gold-primary"}`} />
                </div>
                <p className={`text-2xl font-semibold ${stat.urgent ? "text-red-600" : "text-charcoal"}`}>
                  {stat.value}
                </p>
                {stat.sub && <p className="text-xs text-muted-grey mt-0.5">{stat.sub}</p>}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Task completion */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-rose-gold-primary" />
            Overall Completion
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <Progress value={completionRate} className="flex-1" />
            <span className="text-sm font-semibold text-charcoal w-12 text-right">
              {completionRate}%
            </span>
          </div>
          <p className="text-xs text-muted-grey mt-2">
            {completedTasks} of {totalTasks} tasks completed · {inProgressTasks} in progress
          </p>
        </CardContent>
      </Card>

      {/* Quick actions */}
      <div>
        <h3 className="text-sm font-medium text-charcoal mb-3">Quick actions</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: "Create Heading", icon: Bookmark, href: "/headings" },
            { label: "Add Admin", icon: Users, href: "/users" },
            { label: "View Tasks", icon: CheckSquare, href: "/tasks" },
            { label: "Activity Logs", icon: Activity, href: "/activity" },
          ].map((action) => (
            <Link key={action.label} href={action.href}>
              <div className="flex items-center gap-2 p-3 rounded-lg border border-rose-gold-border bg-white hover:bg-rose-gold-blush hover:border-rose-gold-primary transition-colors cursor-pointer">
                <action.icon className="h-4 w-4 text-rose-gold-primary" />
                <span className="text-sm font-medium text-charcoal">{action.label}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent activity */}
      {recentActivity.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Activity className="h-4 w-4 text-rose-gold-primary" />
                Recent Activity
              </CardTitle>
              <Link href="/activity">
                <Button variant="ghost" size="sm" className="text-xs">View all</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentActivity.map((log: { id: string; description: string; created_at: Date; user: { full_name: string } | null }) => (
              <div key={log.id} className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-rose-gold-primary mt-1.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-charcoal truncate">{log.description}</p>
                  <p className="text-xs text-muted-grey">
                    {log.user?.full_name ?? "System"} · {formatRelative(log.created_at)}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

async function AdminDashboard({ user }: { user: { id: string; full_name: string } }) {
  const [
    totalTasks,
    completedTasks,
    inProgressTasks,
    upcomingTasks,
  ] = await Promise.all([
    prisma.task.count({ where: { is_archived: false } }),
    prisma.task.count({ where: { status: "COMPLETED", is_archived: false } }),
    prisma.task.count({ where: { status: "IN_PROGRESS", is_archived: false } }),
    prisma.task.findMany({
      where: {
        is_archived: false,
        status: { not: "COMPLETED" },
        due_date: {
          gte: new Date(),
          lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      },
      orderBy: { due_date: "asc" },
      take: 5,
      include: {
        heading: { select: { title: true } },
      },
    }),
  ]);

  const overdueTasks = await prisma.task.count({
    where: {
      is_archived: false,
      status: { not: "COMPLETED" },
      due_date: { lt: new Date() },
    },
  });

  const pendingTasks = totalTasks - completedTasks - inProgressTasks;

  const stats = [
    { label: "Total Tasks", value: totalTasks, icon: CheckSquare },
    { label: "Completed", value: completedTasks, icon: CheckSquare },
    { label: "In Progress", value: inProgressTasks, icon: Clock },
    { label: "Overdue", value: overdueTasks, icon: AlertCircle, urgent: overdueTasks > 0 },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={`Hello, ${user.full_name.split(" ")[0]}`}
        description="Your wedding task overview"
        action={
          <Button size="sm" asChild>
            <Link href="/tasks">
              <Plus className="h-4 w-4" />
              New Task
            </Link>
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className={stat.urgent ? "border-red-200" : ""}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-muted-grey">{stat.label}</p>
                <stat.icon className={`h-4 w-4 ${stat.urgent ? "text-red-500" : "text-rose-gold-primary"}`} />
              </div>
              <p className={`text-2xl font-semibold ${stat.urgent ? "text-red-600" : "text-charcoal"}`}>
                {stat.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Upcoming deadlines */}
      {upcomingTasks.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-rose-gold-primary" />
              Upcoming Deadlines (next 7 days)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {upcomingTasks.map((task: { id: string; title: string; due_date: Date | null; heading: { title: string } }) => (
              <Link key={task.id} href={`/tasks`}>
                <div className="flex items-center justify-between p-3 rounded-lg hover:bg-rose-gold-blush transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-charcoal truncate">{task.title}</p>
                    <p className="text-xs text-muted-grey">{task.heading.title}</p>
                  </div>
                  <div className="ml-3 text-right shrink-0">
                    <Badge
                      variant={isOverdue(task.due_date) ? "destructive" : "secondary"}
                      className="text-xs"
                    >
                      {task.due_date ? new Date(task.due_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—"}
                    </Badge>
                  </div>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

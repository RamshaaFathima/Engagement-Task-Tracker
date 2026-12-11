"use client"

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts"

const STATUS_COLORS: Record<string, string> = {
  COMPLETED:   "#22c55e",
  IN_PROGRESS: "#3b82f6",
  NOT_STARTED: "#d1d5db",
  ON_HOLD:     "#f59e0b",
}

const STATUS_LABELS: Record<string, string> = {
  COMPLETED:   "Completed",
  IN_PROGRESS: "In Progress",
  NOT_STARTED: "Not Started",
  ON_HOLD:     "On Hold",
}

interface Props {
  data: { status: string; count: number }[]
}

export function TaskStatusChart({ data }: Props) {
  const filtered = data.filter((d) => d.count > 0)
  if (filtered.length === 0) {
    return <p className="text-sm text-muted-grey text-center py-6">No tasks yet</p>
  }

  const chartData = filtered.map((d) => ({
    name: STATUS_LABELS[d.status] ?? d.status,
    value: d.count,
    color: STATUS_COLORS[d.status] ?? "#e5e7eb",
  }))

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={80}
          paddingAngle={3}
          dataKey="value"
        >
          {chartData.map((entry, i) => (
            <Cell key={i} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip formatter={(value, name) => [value, name]} />
        <Legend iconType="circle" iconSize={8} />
      </PieChart>
    </ResponsiveContainer>
  )
}

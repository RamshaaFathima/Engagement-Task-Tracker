import { Badge } from "@/components/ui/badge";

interface UserStatusBadgeProps {
  is_active: boolean;
}

export function UserStatusBadge({ is_active }: UserStatusBadgeProps) {
  return (
    <Badge
      className={
        is_active
          ? "bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
          : "bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-100"
      }
    >
      {is_active ? "Active" : "Inactive"}
    </Badge>
  );
}

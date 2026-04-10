import { cn } from "@/lib/utils"

interface BadgeProps {
  variant: "draft" | "checked" | "approved" | "default"
  children: React.ReactNode
  className?: string
}

export function Badge({ variant, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        {
          "bg-yellow-100 text-yellow-800": variant === "draft",
          "bg-blue-100 text-blue-800": variant === "checked",
          "bg-green-100 text-green-800": variant === "approved",
          "bg-gray-100 text-gray-800": variant === "default",
        },
        className,
      )}
    >
      {children}
    </span>
  )
}

/* eslint-disable @next/next/no-img-element -- Better Auth images are arbitrary remote URLs. */
import { cn } from "@/lib/utils"

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

function UserAvatar({
  user,
  size = "md",
  className,
}: {
  user: { name: string; image?: string | null }
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const dimension = {
    sm: "size-8 text-[11px]",
    md: "size-9 text-xs",
    lg: "size-11 text-sm",
  }[size]

  if (user.image) {
    return (
      <img
        src={user.image}
        alt=""
        referrerPolicy="no-referrer"
        className={cn(
          "shrink-0 rounded-full border border-line object-cover",
          dimension,
          className
        )}
      />
    )
  }

  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-brand font-semibold text-white",
        dimension,
        className
      )}
    >
      {initials(user.name) || "RE"}
    </span>
  )
}

export { UserAvatar }

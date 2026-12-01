import Image from "next/image";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Image
      src="/logo.svg"
      alt=""
      width={64}
      height={64}
      priority
      className={cn("shrink-0", className)}
    />
  );
}

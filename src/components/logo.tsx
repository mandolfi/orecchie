import Link from "next/link";

export function Logo({ href = "/", size = "md" }: { href?: string; size?: "md" | "lg" }) {
  return (
    <Link href={href} className={`flex items-center gap-2 font-display font-semibold tracking-tight ${size === "lg" ? "text-3xl" : "text-xl"}`}>
      <span aria-hidden className={`relative inline-block rounded-[2px] bg-ink ${size === "lg" ? "h-8 w-6" : "h-6 w-[18px]"}`}>
        <span className="absolute right-0 top-0 h-[7px] w-[7px] bg-ribbon [clip-path:polygon(0_0,100%_100%,100%_0)]" />
      </span>
      Orecchie
    </Link>
  );
}

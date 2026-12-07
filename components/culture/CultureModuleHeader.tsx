"use client";

import Link from "next/link";
import { MailPlus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { text } from "@/src/constants/text";

export function CultureModuleHeader() {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5 sm:mb-8 sm:pb-6">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground sm:text-xs">
        {text.culture.moduleTitle}
      </p>
      <Link
        href="/culture/invitations#new"
        className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
      >
        <MailPlus className="h-4 w-4" />
        Send invite
      </Link>
    </div>
  );
}
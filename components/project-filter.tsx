"use client";

import { useRouter } from "next/navigation";
import { ProjectSelect } from "@/components/project-select";
import { withParams } from "@/lib/query";

export function ProjectFilter({
  value,
  base,
}: {
  value: string;
  base: Record<string, string | null | undefined>;
}) {
  const router = useRouter();
  return (
    <ProjectSelect
      value={value}
      onChange={(next) => {
        router.push(withParams("/knowledge", { ...base, project: next === "all" ? null : next }));
      }}
    />
  );
}

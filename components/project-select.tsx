"use client";

import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { copy } from "@/lib/copy";
import { PROJECTS } from "@/lib/projects";

export function ProjectSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select.Root value={value || "all"} onValueChange={onChange}>
      <Select.Trigger className="select-trigger" aria-label={copy.filterProject} style={{ width: "auto", minWidth: 180 }}>
        <Select.Value />
        <Select.Icon>
          <ChevronDown size={16} aria-hidden />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content className="select-content" position="popper" sideOffset={6}>
          <Select.Viewport>
            <Select.Item className="select-item" value="all">
              <Select.ItemText>{copy.allProjects}</Select.ItemText>
              <Select.ItemIndicator className="ml-auto">
                <Check size={14} aria-hidden />
              </Select.ItemIndicator>
            </Select.Item>
            {PROJECTS.map((project) => (
              <Select.Item key={project.slug} className="select-item" value={project.slug}>
                <Select.ItemText>{project.name}</Select.ItemText>
                <Select.ItemIndicator className="ml-auto">
                  <Check size={14} aria-hidden />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

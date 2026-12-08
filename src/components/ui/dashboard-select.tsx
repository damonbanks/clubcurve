import { ChevronDown } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";

export function DashboardSelect(props: ComponentPropsWithoutRef<"select">) {
  return (
    <span className="dashboard-filter-control">
      <select {...props} />
      <ChevronDown
        className="dashboard-filter-chevron"
        size={16}
        aria-hidden="true"
      />
    </span>
  );
}

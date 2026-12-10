"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { selectPerformanceClub } from "@/app/performance-actions";
import { periods, type Period } from "@/domain/performance";
import { DashboardSelect } from "./ui/dashboard-select";

type Option = { value: string; label: string };

const dateOptions = Object.entries(periods).map(([value, period]) => ({
  value,
  label: period.label,
}));

function FilterSelect({
  label,
  value,
  options,
  onSelect,
  disabled,
}: {
  label: string;
  value: string;
  options: Option[];
  onSelect: (value: string) => void;
  disabled: boolean;
}) {
  return (
    <label className="dashboard-filter">
      <span>{label}</span>
      <DashboardSelect
        value={value}
        disabled={disabled}
        onChange={(event) => onSelect(event.currentTarget.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </DashboardSelect>
    </label>
  );
}

export function PerformanceFilters({
  clubs,
  clubId,
  period,
}: {
  clubs: { clubId: string; clubName: string }[];
  clubId?: string;
  period: Period;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function updateFilters(range: string, club?: string) {
    const params = new URLSearchParams({ range });
    if (club) params.set("club", club);
    router.push(`/?${params}`, { scroll: false });
  }

  return (
    <div className="performance-filters">
      <FilterSelect
        label="Date range"
        value={period}
        options={dateOptions}
        disabled={pending}
        onSelect={(range) => updateFilters(range, clubId)}
      />
      {clubId && (
        <FilterSelect
          label="Club"
          value={clubId}
          disabled={pending}
          options={clubs.map((club) => ({
            value: club.clubId,
            label: club.clubName,
          }))}
          onSelect={(club) => {
            startTransition(() => selectPerformanceClub(club, period));
          }}
        />
      )}
    </div>
  );
}

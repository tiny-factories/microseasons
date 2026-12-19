"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

export interface CityOption {
  id: string;
  name: string;
  country: string;
}

export interface ContinentGroup {
  id: string;
  label: string;
  cities: CityOption[];
}

export function CityPicker({
  continents,
  currentCityId,
}: {
  continents: ContinentGroup[];
  currentCityId: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const onChange = useCallback(
    (cityId: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("city", cityId);
      router.push(`/?${params.toString()}`);
    },
    [router, searchParams]
  );

  return (
    <div className="mb-10">
      <label htmlFor="city-picker" className="sr-only">
        Choose a city
      </label>
      <select
        id="city-picker"
        value={currentCityId}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-2.5 text-sm text-[var(--color-text)] shadow-sm"
      >
        {continents.map((continent) => (
          <optgroup key={continent.id} label={continent.label}>
            {continent.cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}, {city.country}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

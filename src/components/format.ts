const dayFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });

/** "Dec 22" for an ISO calendar date. */
export const formatDay = (iso: string) => dayFormat.format(new Date(`${iso}T00:00:00Z`));

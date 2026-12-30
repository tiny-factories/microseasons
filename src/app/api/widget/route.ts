import { NextResponse, type NextRequest } from "next/server";
import { cacheHeaders, errorResponse, parseSeasonQuery } from "@/lib/season-request";
import { getSeasonMoment, toGlance } from "@/lib/season-service";

export const maxDuration = 300;

/** Compact payload for the browser extension, menu bar app and widgets. */
export async function GET(request: NextRequest) {
  try {
    const moment = await getSeasonMoment(parseSeasonQuery(request));
    return NextResponse.json(toGlance(moment), { headers: cacheHeaders(moment.location.source, moment.almanac.status) });
  } catch (error) {
    return errorResponse(error);
  }
}

import { NextResponse, type NextRequest } from "next/server";
import { cacheHeaders, errorResponse, parseSeasonQuery } from "@/lib/season-request";
import { getSeasonMoment } from "@/lib/season-service";

/** Leaves room for a first-time almanac to finish after the response is sent. */
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  try {
    const moment = await getSeasonMoment(parseSeasonQuery(request));
    return NextResponse.json(moment, { headers: cacheHeaders(moment.location.source, moment.almanac.status) });
  } catch (error) {
    return errorResponse(error);
  }
}

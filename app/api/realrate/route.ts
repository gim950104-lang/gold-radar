
import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.FRED_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "FRED_API_KEY가 없습니다." },
      { status: 500 }
    );
  }

  const url = new URL(
    "https://api.stlouisfed.org/fred/series/observations"
  );

  url.searchParams.set("series_id", "DFII10");
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("file_type", "json");
  url.searchParams.set("sort_order", "desc");
  url.searchParams.set("limit", "10");

  try {
    const response = await fetch(url.toString(), {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok || data.error_code) {
      return NextResponse.json(
        { error: data.error_message ?? "FRED 요청 실패" },
        { status: 502 }
      );
    }

    const observations = (data.observations ?? [])
      .filter(
        (item: { value?: string }) =>
          item.value &&
          item.value !== "." &&
          Number.isFinite(Number(item.value))
      );

    if (observations.length === 0) {
      return NextResponse.json(
        { error: "실질금리 데이터를 찾을 수 없습니다." },
        { status: 502 }
      );
    }

    const latest = observations[0];
    const previous = observations[1] ?? null;

    const currentValue = Number(latest.value);
    const previousValue = previous
      ? Number(previous.value)
      : null;

    const change =
      previousValue !== null
        ? currentValue - previousValue
        : null;

    return NextResponse.json({
      series: "DFII10",
      date: latest.date,
      value: currentValue,
      previous_date: previous?.date ?? null,
      previous_value: previousValue,
      change,
    });

  } catch {
    return NextResponse.json(
      { error: "REAL RATE 데이터를 가져오지 못했습니다." },
      { status: 500 }
    );
  }
}

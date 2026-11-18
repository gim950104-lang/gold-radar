import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.FRED_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "FRED_API_KEY가 없습니다." },
      { status: 500 }
    );
  }

  const url =
    `https://api.stlouisfed.org/fred/series/observations` +
    `?series_id=DFII10` +
    `&api_key=${apiKey}` +
    `&file_type=json` +
    `&sort_order=desc` +
    `&limit=10`;

  try {
    const response = await fetch(url, {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok || data.error_code) {
      return NextResponse.json(
        { error: data.error_message ?? "FRED 요청 실패" },
        { status: 502 }
      );
    }

    const latest = data.observations?.find(
      (item: { value?: string }) =>
        item.value &&
        item.value !== "." &&
        Number.isFinite(Number(item.value))
    );

    if (!latest) {
      return NextResponse.json(
        { error: "실질금리 데이터를 찾을 수 없습니다." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      series: "DFII10",
      date: latest.date,
      value: Number(latest.value),
    });
  } catch {
    return NextResponse.json(
      { error: "REAL RATE 데이터를 가져오지 못했습니다." },
      { status: 500 }
    );
  }
}
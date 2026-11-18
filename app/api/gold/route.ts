import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.TWELVE_DATA_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "TWELVE_DATA_API_KEY가 없습니다." },
      { status: 500 }
    );
  }

  const url = `https://api.twelvedata.com/quote?symbol=XAU/USD&apikey=${apiKey}`;

  try {
    const response = await fetch(url, {
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok || data.status === "error") {
      return NextResponse.json(
        { error: data.message ?? "Twelve Data 요청 실패" },
        { status: 502 }
      );
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "금 가격 데이터를 가져오지 못했습니다." },
      { status: 500 }
    );
  }
}
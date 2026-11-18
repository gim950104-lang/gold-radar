import { NextResponse } from "next/server";

export async function GET() {
  try {
    const response = await fetch("https://biquote.io/api/DXY", {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("DXY 서버 요청 실패");
    }

    const data = await response.json();

    const value = Number(data.mid);

    if (!Number.isFinite(value)) {
      throw new Error("DXY 값을 확인할 수 없습니다.");
    }

    return NextResponse.json({
      symbol: "DXY",
      close: String(value),
      name: "U.S. Dollar Index",
    });
  } catch (error: any) {
    console.error("DXY 데이터 오류:", error);

    return NextResponse.json(
      {
        error: error?.message ?? "DXY 데이터를 가져오지 못했습니다.",
      },
      { status: 500 }
    );
  }
}
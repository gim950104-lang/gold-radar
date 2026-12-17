
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ApiData = Record<string, unknown>;

async function getApiData(
  path: string,
  origin: string
): Promise<ApiData> {
  const response = await fetch(new URL(path, origin), {
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error(
      `${path} API 오류: ${data.error ?? response.status}`
    );
  }

  return data;
}

function toNumber(value: unknown): number | null {
  const number = Number(value);

  return Number.isFinite(number) ? number : null;
}

export async function GET(request: Request) {
  // 개발 환경에서는 테스트를 허용하고,
  // 배포 환경에서는 예약 실행 인증을 확인합니다.
  if (process.env.NODE_ENV !== "development") {
    const cronSecret = process.env.CRON_SECRET;
    const authorization = request.headers.get("authorization");

    if (
      !cronSecret ||
      authorization !== `Bearer ${cronSecret}`
    ) {
      return NextResponse.json(
        { ok: false, error: "인증되지 않은 요청입니다." },
        { status: 401 }
      );
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !secretKey) {
    return NextResponse.json(
      { ok: false, error: "Supabase 환경변수를 확인하세요." },
      { status: 500 }
    );
  }

  try {
    const origin = new URL(request.url).origin;

    // 기존에 만든 4개 API에서 데이터 수집
    const [gold, dxy, us10y, realRate] = await Promise.all([
      getApiData("/api/gold", origin),
      getApiData("/api/dxy", origin),
      getApiData("/api/us10y", origin),
      getApiData("/api/realrate", origin),
    ]);

    // 저장할 숫자 데이터로 변환
    const snapshot = {
      gold_price: toNumber(gold.close),
      gold_change_percent: toNumber(gold.percent_change),
      dxy: toNumber(dxy.close),
      us10y: toNumber(us10y.value),
      us10y_change: toNumber(us10y.change),
      real_rate: toNumber(realRate.value),
      real_rate_change: toNumber(realRate.change),
    };

    // 필수 데이터가 누락되면 저장하지 않음
    const missing = Object.entries(snapshot)
      .filter(([, value]) => value === null)
      .map(([key]) => key);

    if (missing.length > 0) {
      return NextResponse.json(
        {
          ok: false,
          error: "수집된 데이터 중 누락된 값이 있습니다.",
          missing,
        },
        { status: 502 }
      );
    }

    // 서버 전용 Secret Key로 Supabase 연결
    const supabase = createClient(supabaseUrl, secretKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });

    // 스냅샷 저장
    const { data, error } = await supabase
      .from("market_snapshots")
      .insert(snapshot)
      .select("id, captured_at")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json({
      ok: true,
      message: "시장 데이터 저장 성공",
      saved: data,
      snapshot,
    });
  } catch (error) {
    console.error("시장 데이터 저장 오류:", error);

    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "시장 데이터 저장에 실패했습니다.",
      },
      { status: 500 }
    );
  }
}

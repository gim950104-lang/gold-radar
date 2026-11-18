
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GOOGLE_API_KEY;
    const project = process.env.GOOGLE_CLOUD_PROJECT;

    if (!apiKey || !project) {
      return NextResponse.json(
        { error: "Vertex AI 환경변수를 확인하세요." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const {
      gold,
      dxy,
      us10y,
      realRate,
      fed,
    } = body;

    const formatData = (data: any) => {
      if (data === null || data === undefined) {
        return "현재 데이터 확인 불가";
      }

      return typeof data === "object"
        ? JSON.stringify(data)
        : String(data);
    };

    const prompt = `
당신은 금(XAUUSD) 시장을 분석하는 전문 애널리스트입니다.

아래 실시간 시장 데이터를 분석하세요.

[시장 데이터]
금 가격: ${formatData(gold)}
DXY(달러인덱스): ${formatData(dxy)}
미국 10년물 국채금리: ${formatData(us10y)}
미국 실질금리: ${formatData(realRate)}
미국 연방기금금리: ${formatData(fed)}

분석 형식:

1. 시장 방향
상승 우세 / 하락 우세 / 중립 중 하나와 이유를 설명하세요.

2. 핵심 동인
금 가격에 영향을 주는 핵심 요인 2~3개를 설명하세요.

3. 주요 지표 해석
DXY, 미국 실질금리, 국채금리, Fed 정책을 해석하세요.

4. 단기 전망
상승 압력 / 하락 압력 / 혼조 중 하나를 판단하세요.

5. 주요 리스크
분석을 바꿀 수 있는 핵심 변수 1~2개를 제시하세요.

6. 결론
현재 금 시장 상황을 2문장 이내로 정리하세요.

작성 규칙:
- 반드시 한국어로 작성하세요.
- 전문적이면서 일반 투자자도 이해하기 쉽게 작성하세요.
- 각 항목은 최대 1~2문장으로 작성하세요.
- 전체 답변은 최대 300자 내외로 작성하세요.
- 투자 추천이나 매수·매도 지시는 하지 마세요.
- 별표, 해시태그, 마크다운 굵게 표시는 사용하지 마세요.
- 데이터가 없는 지표만 현재 데이터 확인 불가라고 표시하세요.
- 데이터에 없는 사실을 만들어내지 마세요.
`;

    const ai = new GoogleGenAI({
  vertexai: true,
  apiKey: process.env.GOOGLE_API_KEY,
});

    const result = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
    });

    const analysis = result.text?.trim();

    if (!analysis) {
      throw new Error("Gemini 분석 결과가 비어 있습니다.");
    }

    return NextResponse.json({ analysis });

  } catch (error: any) {
    console.error("Vertex AI 분석 오류:", error);

    return NextResponse.json(
      {
        error: error?.message ?? "AI 분석 중 오류가 발생했습니다.",
      },
      { status: 500 }
    );
  }
}

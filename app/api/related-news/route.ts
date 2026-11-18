
import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";

export const runtime = "nodejs";

interface CurrentsArticle {
  title?: string;
  description?: string;
  url?: string;
  author?: string;
  published?: string;
  language?: string;
}

interface EventSearch {
  query: string;
  keywords: string[];
}

// 경제 이벤트별 한국어 뉴스 검색어
const EVENT_SEARCH: Record<string, EventSearch> = {
  "construction spending": {
    query: '"미국 건설지출" OR "미국 건설 투자"',
    keywords: ["건설지출", "건설 투자"],
  },
  "ism manufacturing pmi": {
    query: '"미국 ISM 제조업" OR "미국 제조업 PMI"',
    keywords: ["ISM", "제조업 PMI", "제조업"],
  },
  "ism services pmi": {
    query: '"미국 ISM 서비스업" OR "미국 서비스업 PMI"',
    keywords: ["ISM", "서비스업 PMI", "서비스업"],
  },
  "factory orders": {
    query: '"미국 공장주문" OR "미국 제조업 주문"',
    keywords: ["공장주문", "제조업 주문"],
  },
  "jolts job openings": {
    query: '"미국 JOLTS" OR "미국 구인건수"',
    keywords: ["JOLTS", "구인건수"],
  },
  "employment cost index": {
    query: '"미국 고용비용지수" OR "미국 임금 상승률"',
    keywords: ["고용비용지수", "임금 상승"],
  },
  "adp employment report": {
    query: '"미국 ADP 고용" OR "ADP 민간고용"',
    keywords: ["ADP", "민간고용"],
  },
  "retail sales": {
    query: '"미국 소매판매" OR "미국 소비지출"',
    keywords: ["소매판매", "소비지출"],
  },
  "gdp": {
    query: '"미국 GDP" OR "미국 경제성장률" OR "미국 국내총생산"',
    keywords: ["GDP", "경제성장률", "국내총생산"],
  },
  "us gdp": {
    query: '"미국 GDP" OR "미국 경제성장률" OR "미국 국내총생산"',
    keywords: ["GDP", "경제성장률", "국내총생산"],
  },
  "us cpi": {
    query: '"미국 CPI" OR "미국 소비자물가지수" OR "미국 소비자물가"',
    keywords: ["CPI", "소비자물가", "소비자물가지수"],
  },
  "us core cpi": {
    query: '"미국 근원 CPI" OR "근원 소비자물가지수"',
    keywords: ["근원 CPI", "근원 소비자물가"],
  },
  "us ppi": {
    query: '"미국 PPI" OR "미국 생산자물가지수" OR "미국 생산자물가"',
    keywords: ["PPI", "생산자물가", "생산자물가지수"],
  },
  "ppi": {
    query: '"미국 PPI" OR "미국 생산자물가지수"',
    keywords: ["PPI", "생산자물가"],
  },
  "us nonfarm payrolls": {
    query: '"미국 비농업 고용" OR "미국 고용보고서" OR "미국 고용지표"',
    keywords: ["비농업", "고용보고서", "고용지표"],
  },
  "nonfarm payrolls": {
    query: '"미국 비농업 고용" OR "미국 고용보고서" OR "미국 고용지표"',
    keywords: ["비농업", "고용보고서", "고용지표"],
  },
  "us unemployment rate": {
    query: '"미국 실업률" OR "미국 노동시장"',
    keywords: ["미국 실업률", "노동시장"],
  },
  "fed interest rate decision": {
    query: '"미국 연준 금리" OR "미국 기준금리 결정" OR "연준 금리 결정"',
    keywords: ["연준", "기준금리", "금리 결정"],
  },
  "fomc meeting": {
    query: '"미국 FOMC" OR "연준 회의" OR "연방공개시장위원회"',
    keywords: ["FOMC", "연준 회의", "연방공개시장위원회"],
  },
  "pce price index": {
    query: '"미국 PCE" OR "미국 개인소비지출 물가지수"',
    keywords: ["PCE", "개인소비지출"],
  },
  "core pce price index": {
    query: '"미국 근원 PCE" OR "근원 개인소비지출"',
    keywords: ["근원 PCE", "근원 개인소비지출"],
  },
  "initial jobless claims": {
    query: '"미국 신규 실업수당" OR "미국 실업수당 청구"',
    keywords: ["실업수당", "실업수당 청구"],
  },
};

class CurrentsApiError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "CurrentsApiError";
  }
}

function getEventSearch(name: string): EventSearch | null {
  const normalized = name.toLowerCase();

  const mapped = EVENT_SEARCH[normalized];

  if (mapped) return mapped;

  // 미국 단기국채 입찰 이벤트
  const treasuryMatch = name.match(
    /Treasury\s+(\d+)-Week Bill Auction/i
  );

  if (treasuryMatch) {
    return {
      query:
        '"미국 단기국채 입찰" OR "미국 재무부 국채" OR "미국 국채 수익률"',
      keywords: ["단기국채", "국채 입찰", "국채 수익률"],
    };
  }

  // 등록되지 않은 이벤트는 잘못된 기사를 연결하지 않음
  return null;
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "언론사";
  }
}

function getArticleScore(
  article: CurrentsArticle,
  keywords: string[]
): number {
  const title = article.title ?? "";
  const description = article.description ?? "";

  let score = 0;

  for (const keyword of keywords) {
    if (title.toLowerCase().includes(keyword.toLowerCase())) {
      score += 10;
    }

    if (
      description.toLowerCase().includes(keyword.toLowerCase())
    ) {
      score += 3;
    }
  }

  return score;
}

// 이벤트명 + 발표 날짜에 따른 기사 선택
// 30분 동안 동일 이벤트 결과 재사용
const getCachedEventArticle = unstable_cache(
  async (eventName: string, eventDate: string) => {
    const apiKey = process.env.CURRENTS_API_KEY;

    if (!apiKey) {
      throw new CurrentsApiError(
        "CURRENTS_API_KEY 환경변수가 없습니다.",
        500
      );
    }

    const search = getEventSearch(eventName);

    if (!search) {
      return null;
    }

    const apiUrl = new URL(
      "https://api.currentsapi.services/v1/search"
    );

   apiUrl.searchParams.set("query", search.query);
    apiUrl.searchParams.set("language", "ko");
    apiUrl.searchParams.set("page_number", "1");
    apiUrl.searchParams.set("page_size", "20");
    apiUrl.searchParams.set("type", "1");

    // 무료 플랜 검색 기간: 최근 6일
    // API의 최대 검색 기간 7일 이내로 설정
    const now = new Date();

    const startDate = new Date(
      now.getTime() - 6 * 24 * 60 * 60 * 1000
    );

    apiUrl.searchParams.set(
      "start_date",
      startDate.toISOString()
    );

    apiUrl.searchParams.set(
      "end_date",
      now.toISOString()
    );

    console.log(
      "Currents 한국 뉴스 요청:",
      eventName,
      eventDate
    );

    const response = await fetch(apiUrl.toString(), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(12000),
    });

    const responseText = await response.text();

    if (!response.ok) {
      console.error(
        "Currents API 오류:",
        response.status,
        responseText.slice(0, 500)
      );

      throw new CurrentsApiError(
        response.status === 429
          ? "무료 API 일일 요청 한도를 초과했습니다."
          : `Currents API 요청 실패 (${response.status})`,
        response.status
      );
    }

    let data: {
      status?: string;
      message?: string;
      msg?: string;
      news?: CurrentsArticle[];
    };

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new CurrentsApiError(
        "Currents 응답이 JSON 형식이 아닙니다.",
        502
      );
    }

    if (
      data.status === "error" ||
      !Array.isArray(data.news)
    ) {
      throw new CurrentsApiError(
        data.message || data.msg || "뉴스 응답 형식 오류",
        502
      );
    }

    const candidates = data.news
      .filter(
        (article) =>
          article.title &&
          article.url &&
          article.language === "ko"
      )
      .filter((article) => {
        try {
          const url = new URL(article.url!);
          return (
            url.protocol === "https:" ||
            url.protocol === "http:"
          );
        } catch {
          return false;
        }
      })
     .map((article) => ({
  article,
  score: getArticleScore(article, search.keywords),
}))
.filter((item) => item.score >= 10)
      .sort((a, b) => {
        if (a.score !== b.score) {
          return b.score - a.score;
        }

        return (
          Date.parse(b.article.published ?? "") -
          Date.parse(a.article.published ?? "")
        );
      });

    if (candidates.length === 0) {
      return null;
    }

    const selected = candidates[0].article;

    return {
      title: selected.title ?? "",
      url: selected.url ?? "",
      seendate: selected.published ?? "",
      domain: getDomain(selected.url ?? ""),
      category: "한국 관련 기사",
    };
  },
  ["gold-radar-currents-event-v3"],
  {
    revalidate: 1800,
  }
);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const eventName = searchParams.get("name")?.trim();
    const eventDate = searchParams.get("date")?.trim();

    if (
      !eventName ||
      !eventDate ||
      !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)
    ) {
      return NextResponse.json(
        { error: "이벤트 이름과 발표 날짜가 필요합니다." },
        { status: 400 }
      );
    }

    const article = await getCachedEventArticle(
      eventName,
      eventDate
    );

    return NextResponse.json({
      article,
      eventName,
      eventDate,
      source: "Currents News API",
      attribution: {
        label: "Powered by Currents News API",
        url: "https://currentsapi.services/",
      },
    });

  } catch (error) {
    console.error("한국 관련 뉴스 오류:", error);

    if (error instanceof CurrentsApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : "알 수 없는 오류";

    return NextResponse.json(
      { error: message },
      { status: 502 }
    );
  }
}

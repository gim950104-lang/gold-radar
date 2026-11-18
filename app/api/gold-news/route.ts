
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 900;

const SEARCH_QUERY =
  '금값 OR "금 시세" OR "국제 금 가격" OR "금 투자" OR "금 ETF" OR 골드바 OR "KRX 금시장"';

const NEWS_URL = new URL(
  "https://news.google.com/rss/search"
);

NEWS_URL.searchParams.set("q", SEARCH_QUERY);
NEWS_URL.searchParams.set("hl", "ko");
NEWS_URL.searchParams.set("gl", "KR");
NEWS_URL.searchParams.set("ceid", "KR:ko");

type GoldNews = {
  title: string;
  source: string;
  source_url: string | null;
  published_at: string;
  published_label: string;
  url: string;
};

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, num) =>
      String.fromCodePoint(Number(num))
    )
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();
}

function getTag(
  xml: string,
  tag: string
): string {
  const regex = new RegExp(
    `<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`,
    "i"
  );

  const match = xml.match(regex);

  return match ? decodeXml(match[1]) : "";
}

function getAttribute(
  xml: string,
  tag: string,
  attribute: string
): string | null {
  const tagMatch = xml.match(
    new RegExp(`<${tag}\\b([^>]*)>`, "i")
  );

  if (!tagMatch) return null;

  const attributeMatch = tagMatch[1].match(
    new RegExp(`${attribute}=["']([^"']+)["']`, "i")
  );

  return attributeMatch
    ? decodeXml(attributeMatch[1])
    : null;
}

function formatKoreanDate(date: Date): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function parseNews(xml: string): GoldNews[] {
  const blocks =
    xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) ?? [];

  const news: GoldNews[] = [];

  for (const item of blocks) {
    const title = getTag(item, "title");
    const link = getTag(item, "link");
    const pubDate = getTag(item, "pubDate");

    const sourceMatch = item.match(
      /<source\b[^>]*>([\s\S]*?)<\/source>/i
    );

    const source = sourceMatch
      ? decodeXml(sourceMatch[1])
      : "뉴스 출처";

    const sourceUrl = getAttribute(
      item,
      "source",
      "url"
    );

    if (!title || !link || !pubDate) continue;

    const publishedDate = new Date(pubDate);

    if (Number.isNaN(publishedDate.getTime())) {
      continue;
    }

    if (!link.startsWith("https://")) {
      continue;
    }

    news.push({
      title,
      source,
      source_url: sourceUrl,
      published_at: publishedDate.toISOString(),
      published_label: formatKoreanDate(publishedDate),
      url: link,
    });
  }

  const uniqueNews = news.filter(
    (item, index, array) =>
      array.findIndex(
        (other) => other.title === item.title
      ) === index
  );

  return uniqueNews
    .sort(
      (a, b) =>
        new Date(b.published_at).getTime() -
        new Date(a.published_at).getTime()
    )
    .slice(0, 10);
}

export async function GET() {
  try {
    const response = await fetch(
      NEWS_URL.toString(),
      {
        next: { revalidate: 900 },
        headers: {
          "User-Agent": "GOLD-RADAR/1.0",
          Accept: "application/rss+xml, application/xml, text/xml",
        },
      }
    );

    if (!response.ok) {
      throw new Error(
        `뉴스 수집 오류: ${response.status}`
      );
    }

    const xml = await response.text();

    if (!xml.includes("<rss") && !xml.includes("<feed")) {
      throw new Error("뉴스 RSS 형식이 올바르지 않습니다.");
    }

    const news = parseNews(xml);

    return NextResponse.json(
      {
        count: news.length,
        news,
        source: "Google News RSS",
        updated_at: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control":
            "public, s-maxage=900, stale-while-revalidate=1800",
        },
      }
    );

  } catch (error) {
    console.error("금 관련 뉴스 수집 오류:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "금 관련 뉴스를 불러오지 못했습니다.",
        news: [],
        count: 0,
      },
      { status: 500 }
    );
  }
}

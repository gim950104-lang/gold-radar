
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Impact = "high" | "medium";

type EventConfig = {
  name: string;
  category: string;
  impact: Impact;
  url: string;
};

type EventItem = {
  name: string;
  date: string;
  time_local: string | null;
  release_at_utc: string | null;
  impact: Impact;
  category: string;
  source_url: string;
  url: string;
  consensus: null;
  prior: null;
  actual: null;
};

const BLS_URL =
  "https://www.bls.gov/schedule/news_release/bls.ics";

const BEA_URL =
  "https://www.bea.gov/news/schedule/full";

const BLS_CONFIG: {
  match: RegExp;
  config: EventConfig;
}[] = [
  {
    match: /consumer price index/i,
    config: {
      name: "US CPI",
      category: "inflation",
      impact: "high",
      url: "https://www.bls.gov/cpi/",
    },
  },
  {
    match: /employment situation/i,
    config: {
      name: "US Nonfarm Payrolls",
      category: "employment",
      impact: "high",
      url: "https://www.bls.gov/news.release/empsit.htm",
    },
  },
  {
    match: /job openings and labor turnover|JOLTS/i,
    config: {
      name: "JOLTS Job Openings",
      category: "employment",
      impact: "medium",
      url: "https://www.bls.gov/jlt/",
    },
  },
  {
    match: /producer price index/i,
    config: {
      name: "US PPI",
      category: "inflation",
      impact: "high",
      url: "https://www.bls.gov/ppi/",
    },
  },
  {
    match: /employment cost index/i,
    config: {
      name: "Employment Cost Index",
      category: "employment",
      impact: "medium",
      url: "https://www.bls.gov/eci/",
    },
  },
];

const BEA_CONFIG: {
  match: RegExp;
  config: EventConfig;
}[] = [
  {
    match: /GDP\s*\((Advance|Second|Third) Estimate/i,
    config: {
      name: "GDP",
      category: "growth",
      impact: "high",
      url: "https://www.bea.gov/data/gdp/gross-domestic-product",
    },
  },
  {
    match: /Personal Income and Outlays/i,
    config: {
      name: "PCE Price Index",
      category: "inflation",
      impact: "high",
      url: "https://www.bea.gov/data/income-saving/personal-income",
    },
  },
];

function getZonedParts(date: Date, zone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const result: Record<string, string> = {};

  for (const part of parts) {
    result[part.type] = part.value;
  }

  return result;
}

function easternToUTC(date: string, time: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);

  const target = Date.UTC(
    year,
    month - 1,
    day,
    hour,
    minute
  );

  let guess = target;

  for (let i = 0; i < 4; i++) {
    const parts = getZonedParts(
      new Date(guess),
      "America/New_York"
    );

    const actual = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute)
    );

    guess += target - actual;
  }

  return new Date(guess);
}

function createEvent(
  config: EventConfig,
  utc: Date
): EventItem {
  const seoul = getZonedParts(utc, "Asia/Seoul");

  return {
    name: config.name,
    date: `${seoul.year}-${seoul.month}-${seoul.day}`,
    time_local: `${seoul.hour}:${seoul.minute}`,
    release_at_utc: utc.toISOString(),
    impact: config.impact,
    category: config.category,
    source_url: config.url,
    url: config.url,
    consensus: null,
    prior: null,
    actual: null,
  };
}

function parseBLS(ics: string): EventItem[] {
  const unfolded = ics.replace(/\r?\n[ \t]/g, "");
  const blocks =
    unfolded.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g) ?? [];

  const events: EventItem[] = [];

  for (const block of blocks) {
    const summary =
      block.match(/^SUMMARY[^:]*:(.*)$/im)?.[1]?.trim() ?? "";

    const dateLine = block.match(
      /^DTSTART(?:;[^:]*)?:(\d{8})(?:T(\d{6})(Z)?)?/im
    );

    if (!dateLine) continue;

    const found = BLS_CONFIG.find((item) =>
      item.match.test(summary)
    );

    if (!found) continue;

    const datePart = dateLine[1];
    const timePart = dateLine[2];

    if (!timePart) continue;

    const usDate =
      `${datePart.slice(0, 4)}-${datePart.slice(4, 6)}-${datePart.slice(6, 8)}`;

    const usTime =
      `${timePart.slice(0, 2)}:${timePart.slice(2, 4)}`;

    const isUTC = dateLine[3] === "Z";

    const utc = isUTC
      ? new Date(`${usDate}T${usTime}:00Z`)
      : easternToUTC(usDate, usTime);

    if (!Number.isNaN(utc.getTime())) {
      events.push(createEvent(found.config, utc));
    }
  }

  return events;
}

function decodeHTML(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function parseBEA(html: string): EventItem[] {
  const rows = html.match(/<tr[\s\S]*?<\/tr>/gi) ?? [];
  const events: EventItem[] = [];

  const monthNumbers: Record<string, string> = {
    january: "01",
    february: "02",
    march: "03",
    april: "04",
    may: "05",
    june: "06",
    july: "07",
    august: "08",
    september: "09",
    october: "10",
    november: "11",
    december: "12",
  };

  for (const row of rows) {
    const text = decodeHTML(
      row
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
    );

    const found = BEA_CONFIG.find((item) =>
      item.match.test(text)
    );

    if (!found) continue;

    const dateMatch = text.match(
      /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})?\s*(?:[-,]\s*)?(\d{1,2}:\d{2}\s*[AP]M)/i
    );

    if (!dateMatch) continue;

    const [, monthName, day, yearText, timeText] = dateMatch;

    const month =
      monthNumbers[monthName.toLowerCase()];

    const year = yearText
      ? Number(yearText)
      : new Date().getFullYear();

    const usDate =
      `${year}-${month}-${String(Number(day)).padStart(2, "0")}`;

    const timeMatch = timeText
      .replace(/\s+/g, "")
      .toUpperCase()
      .match(/^(\d{1,2}):(\d{2})(AM|PM)$/);

    if (!timeMatch) continue;

    let hour = Number(timeMatch[1]);

    if (timeMatch[3] === "PM" && hour !== 12) {
      hour += 12;
    }

    if (timeMatch[3] === "AM" && hour === 12) {
      hour = 0;
    }

    const usTime =
      `${String(hour).padStart(2, "0")}:${timeMatch[2]}`;

    const utc = easternToUTC(usDate, usTime);

    if (!Number.isNaN(utc.getTime())) {
      events.push(createEvent(found.config, utc));
    }
  }

  return events;
}

export async function GET() {
  try {
    const [blsResult, beaResult] = await Promise.allSettled([
      fetch(BLS_URL, {
        cache: "no-store",
        headers: {
          "User-Agent": "GoldRadar/1.0",
        },
      }),

      fetch(BEA_URL, {
        cache: "no-store",
        headers: {
          "User-Agent": "GoldRadar/1.0",
        },
      }),
    ]);

    const events: EventItem[] = [];
    const sourceErrors: string[] = [];

    if (
      blsResult.status === "fulfilled" &&
      blsResult.value.ok
    ) {
      events.push(
        ...parseBLS(await blsResult.value.text())
      );
    } else {
      sourceErrors.push("BLS 일정 수집 실패");
    }

    if (
      beaResult.status === "fulfilled" &&
      beaResult.value.ok
    ) {
      events.push(
        ...parseBEA(await beaResult.value.text())
      );
    } else {
      sourceErrors.push("BEA 일정 수집 실패");
    }

    const now = Date.now();

    const uniqueEvents = events
      .filter(
        (event) =>
          event.release_at_utc &&
          new Date(event.release_at_utc).getTime() > now
      )
      .filter(
        (event, index, array) =>
          array.findIndex(
            (item) =>
              item.name === event.name &&
              item.release_at_utc === event.release_at_utc
          ) === index
      )
      .sort((a, b) =>
        a.release_at_utc!.localeCompare(
          b.release_at_utc!
        )
      );

    const today = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Seoul",
    }).format(new Date());

    return NextResponse.json(
      {
        from: today,
        count: uniqueEvents.length,
        events: uniqueEvents,
        source: "BLS + BEA",
        source_errors: sourceErrors,
        updated_at: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("경제 일정 API 오류:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "경제 일정 데이터를 불러오지 못했습니다.",
      },
      { status: 500 }
    );
  }
}

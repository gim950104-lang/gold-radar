"use client";

import { useEffect, useState } from "react";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";

type GoldData = {
  symbol: string;
  name: string;
  close: string;
  high: string;
  low: string;
  change: string;
  percent_change: string;
};
type Us10yData = {
  series: string;
  date: string;
  value: string;
};


type GoldNewsItem = {
  title: string;
  source: string;
  source_url: string | null;
  published_at: string;
  published_label: string;
  url: string;
};

function GoldNewsSection() {
  const [news, setNews] = useState<GoldNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchGoldNews() {
      try {
        const response = await fetch("/api/gold-news", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "뉴스 수집 실패");
        }

        if (active) {
          setNews(Array.isArray(data.news) ? data.news : []);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "뉴스를 불러오지 못했습니다."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchGoldNews();

    const interval = setInterval(
      fetchGoldNews,
      15 * 60 * 1000
    );

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <section
      style={{
        marginTop: "0",
padding: "20px",
background: "#101114",
border: "1px solid #292929",
borderRadius: "18px",
width: "48%",
flex: "0 0 48%",
height: "340px",
minHeight: "340px",
maxHeight: "340px",
display: "flex",
flexDirection: "column",
overflow: "hidden",
boxSizing: "border-box",
      }}
    >
      <div
        style={{
          color: "#D6A64B",
          fontSize: "11px",
          fontWeight: 800,
          letterSpacing: "2px",
        }}
      >
        GOLD NEWS
      </div>

      <h2
        style={{
          fontSize: "22px",
          fontWeight: 800,
          marginTop: "8px",
          color: "#fff",
        }}
      >
        국내 금 시장 뉴스
      </h2>

      <p
        style={{
          color: "#92949b",
          fontSize: "13px",
          marginTop: "8px",
          marginBottom: "22px",
        }}
      >
        금값 · 금 시세 · 금 투자 · 금 ETF 관련 최신 소식
      </p>

      {loading && (
        <p style={{ color: "#aaa" }}>
          금 관련 뉴스를 불러오는 중...
        </p>
      )}

      {error && (
        <p style={{ color: "#e8a0a0" }}>
          {error}
        </p>
      )}

      {!loading && !error && news.length === 0 && (
        <p style={{ color: "#aaa" }}>
          현재 표시할 뉴스가 없습니다.
        </p>
      )}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          flex: 1,
minHeight: 0,
overflowY: "auto",
paddingRight: "4px",
        }}
      >
        {news.map((item) => (
          <a
            key={item.url}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "block",
              padding: "18px",
              background: "#17191e",
              border: "1px solid #292c32",
              borderRadius: "12px",
              textDecoration: "none",
              color: "#fff",
            }}
          >
            <div
              style={{
                fontSize: "15px",
                fontWeight: 700,
                lineHeight: 1.6,
              }}
            >
              {item.title}
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                marginTop: "12px",
                color: "#999da6",
                fontSize: "12px",
              }}
            >
              <span>{item.source}</span>
              <span>{item.published_label}</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const [gold, setGold] = useState<GoldData | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [showAiAnalysis, setShowAiAnalysis] = useState(false);
  const [aiBriefing, setAiBriefing] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [loading, setLoading] = useState(false);
const [us10y, setUs10y] = useState<Us10yData | null>(null);
const [selectedEvent, setSelectedEvent] = useState<any | null>(null);
type RealRateData = {
  series: string;
  date: string;
  value: string;
};

const [realRate, setRealRate] = useState<RealRateData | null>(null);
const [fed, setFed] = useState<any>(null);
const [dxy, setDxy] = useState<any>(null);
const [events, setEvents] = useState<any[]>([]);

// 페이지 접속 시 전체 뉴스 자동 수집

  // 선택한 경제 이벤트의 한국 기사 한 개 가져오기






useEffect(() => {
  async function fetchEvents() {
    try {
      const response = await fetch("/api/event");
      const data = await response.json();

      if (response.ok && Array.isArray(data.events)) {
        setEvents(data.events);
      }
    } catch (error) {
      console.error("경제 일정 불러오기 실패:", error);
    }
  }

  fetchEvents();
}, []);
async function fetchDxy() {
  try {
    const response = await fetch("/api/dxy");
    const data = await response.json();

    if (!response.ok || data.error) {
      throw new Error(data.error);
    }

    setDxy(data);
  } catch (error) {
    console.error("DXY 데이터를 가져오지 못했습니다.", error);
  }
}
async function fetchAiBriefing() {
  if (!gold || !dxy || !us10y || !realRate || !fed) {
    return;
  }

  try {
    const response = await fetch("/api/ai-analysis", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        gold,
        dxy,
        us10y,
        realRate,
        fed,
      }),
    });

    const text = await response.text();

    let data: any = {};

    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      console.error("AI 분석 응답 오류");
      return;
    }

    if (!response.ok) {
      console.error(data.error ?? "AI 분석 실패");
      return;
    }

    const analysisText = data.analysis ?? "";

setAiAnalysis(analysisText);

const briefingLines = analysisText
  .split("\n")
  .map((line: string) => line.trim())
  .filter(Boolean);

setAiBriefing(briefingLines.slice(1, 3).join(" "));
  } catch (error) {
    console.error("AI MARKET BRIEFING 오류:", error);
  }
}
useEffect(() => {
  fetchDxy();
const interval = setInterval(fetchDxy, 60000);

  return () => clearInterval(interval);
}, []);
  async function fetchGold() {
    try {
      const response = await fetch("/api/gold");
      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error);
      }

      setGold(data);
    } catch (error) {
      console.error("금 가격을 가져오지 못했습니다.", error);
    } finally {
      setLoading(false);
    }
  }
async function fetchUs10y() {
  try {
    const response = await fetch("/api/us10y");
    const data = await response.json();

    if (!response.ok || data.error) {
      throw new Error(data.error);
    }

    setUs10y(data);
  } catch (error) {
    console.error("US10Y 데이터를 가져오지 못했습니다.", error);
  }
}
useEffect(() => {
  fetchUs10y();

  const interval = setInterval(fetchUs10y, 60000);

  return () => clearInterval(interval);
}, []);
async function fetchRealRate() {
  try {
    const response = await fetch("/api/realrate");
    const data = await response.json();

    if (!response.ok || data.error) {
      throw new Error(data.error);
    }

    setRealRate(data);
  } catch (error) {
    console.error("REAL RATE 데이터를 가져오지 못했습니다.", error);
  }
}
useEffect(() => {
  fetchRealRate();

  const interval = setInterval(fetchRealRate, 60000);

  return () => clearInterval(interval);
}, []);
async function fetchFed() {
  try {
    const response = await fetch("/api/fed");
    const data = await response.json();

    if (!response.ok || data.error) {
      throw new Error(data.error);
    }

    setFed(data);
  } catch (error) {
    console.error("FED 데이터를 가져오지 못했습니다.", error);
  }
}
 useEffect(() => {
  async function updateMarketData() {
    await Promise.all([
      fetchGold(),
      fetchUs10y(),
      fetchRealRate(),
      fetchFed(),
      fetchDxy(),
    ]);
  }

  updateMarketData();

  const interval = setInterval(() => {
    updateMarketData();
  }, 300000);

  return () => clearInterval(interval);
}, []);

  const price = gold ? Number(gold.close).toFixed(2) : "----";
  const change = gold ? Number(gold.change).toFixed(2) : "--";
  const percent = gold
    ? Number(gold.percent_change).toFixed(2)
    : "--";
  const high = gold ? Number(gold.high).toFixed(2) : "----";
  const low = gold ? Number(gold.low).toFixed(2) : "----";
const us10yValue = us10y ? Number(us10y.value).toFixed(2) : "--";
const pressureScore = us10y ? Math.max(0, Math.min(100, Math.round(100 - Number(us10y.value) * 10))) : null;
  const isUp = Number(gold?.change ?? 0) >= 0;

  return (
    <main className="dashboard">

      {/* HEADER */}
      <header className="header">
        <div className="logo">
          <div className="logo-mark">G</div>

          <div>
            <div className="logo-title">GOLD RADAR</div>
            <div className="logo-subtitle">
              AI MARKET INTELLIGENCE
            </div>
          </div>
        </div>

        <div className="header-right">
          <div className="live">
            <span className="live-dot"></span>
            MARKET LIVE
          </div>

<Show when="signed-out">
  <SignInButton mode="modal" fallbackRedirectUrl="/">
    <button
      type="button"
      style={{
        background: "transparent",
        color: "#ffffff",
        border: "1px solid #393939",
        borderRadius: "8px",
        padding: "9px 14px",
        fontSize: "13px",
        fontWeight: 700,
        cursor: "pointer",
      }}
    >
      로그인
    </button>
  </SignInButton>

  <SignUpButton mode="modal" fallbackRedirectUrl="/">
    <button type="button" className="pro-button">
      회원가입
    </button>
  </SignUpButton>
</Show>

<Show when="signed-in">
  <UserButton />
</Show>

          <button className="pro-button">
            PRO

          </button>
        </div>
      </header>


      {/* MAIN */}
      <div className="container">

        {/* TITLE */}
        <section className="hero">
          <div>
            <div className="eyebrow">
              XAUUSD · GOLD MARKET
            </div>

            <h1>
              금 시장을
              <br />
              <span>AI가 대신 감시합니다.</span>
            </h1>

            <p>
              금 가격에 영향을 주는 주요 시장 데이터를 분석하고
              <br />
              중요한 변화가 발생하면 알려드립니다.
            </p>
          </div>

         <GoldNewsSection />
        </section>


        {/* GOLD PRICE */}
        <section className="price-card">

          <div className="price-left">
            <div className="card-label">
              XAUUSD
            </div>

            <div className="price">
              {loading ? "Loading..." : `$${price}`}
            </div>

            <div
              className="price-change"
              style={{
                color: isUp ? "#42d392" : "#ef6b6b",
              }}
            >
              <span>
                {isUp ? "▲" : "▼"} {change}
              </span>

              <span>
                ({percent}%)
              </span>

              <small>오늘</small>
            </div>
          </div>


          {/* CHART */}
          <div className="chart">
            <div className="chart-line"></div>
            <div className="chart-grid"></div>
          </div>




        </section>


        {/* PRESSURE */}
        <section className="section">

          <div className="section-header">

            <div>
              <div className="section-label">
                AI ANALYSIS
              </div>

              <h2>
                GOLD PRESSURE
              </h2>
            </div>

            <div className="updated">
              ● 방금 업데이트
            </div>

          </div>


          <div className="pressure-grid">

            <div className="score-card">

              <div className="score-top">
                <span>상승 압력</span>

                <span className="score-status">
                  ANALYZING
                </span>
              </div>

              <div className="score">
                {pressureScore}
                <span>/100</span>
              </div>

              <div className="score-bar">
                <div className="score-fill"></div>
              </div>

              <p>
                현재 시장 데이터를 분석하고 있습니다.
                <strong>
                  AI 분석 준비 중
                </strong>
              </p>

            </div>


            <div className="factor-card">

              <div className="factor-title">
                KEY FACTORS
              </div>


              <div className="factor">
                <div>
                  <strong>DXY</strong>
                  <span>달러 인덱스</span>
                </div>

               <b>
  {dxy ? Number(dxy.close).toFixed(2) : "--"}
</b>
              </div>


              <div className="factor">
                <div>
                  <strong>US10Y</strong>
                  <span>미국 10년물 금리</span>
                </div>

                <b>
                  {us10yValue}%
                </b>
              </div>


              <div className="factor">
                <div>
                  <strong>REAL RATE</strong>
                  <span>미국 실질금리</span>
                </div>
<b>{realRate ? `${realRate.value}%` : "-"}</b>

              </div>


              <div className="factor">
                <div>
                  <strong>FED</strong>
                  <span>금리 전망</span>
                </div>

               <b>
  {fed ? `${fed.value}%` : "분석 준비"}
</b>
              </div>

            </div>

          </div>

        </section>


        {/* MARKET EVENT */}
        <section className="section">

          <div className="section-header">

            <div>
              <div className="section-label">
                MARKET EVENTS
              </div>

              <h2>
                오늘 주목할 이벤트
              </h2>
            </div>

          </div>



<div className="events">

{events.length > 0 ? (
  events.slice(0, 5).map((event, index) => {
    const eventNames: Record<string, string> = {
      "US CPI": "미국 소비자물가지수(CPI)",
      "US Core CPI": "미국 근원 소비자물가지수",
      "US PPI": "미국 생산자물가지수(PPI)",
      "US Nonfarm Payrolls": "미국 비농업 고용지표",
      "Nonfarm Payrolls": "미국 비농업 고용지표",
      "US Unemployment Rate": "미국 실업률",
      "US GDP": "미국 국내총생산(GDP)",
      "GDP": "미국 국내총생산(GDP)",
      "Retail Sales": "미국 소매판매",
      "Fed Interest Rate Decision": "미국 연준 기준금리 결정",
      "FOMC Meeting": "미국 FOMC 회의",
      "PCE Price Index": "미국 개인소비지출(PCE) 물가지수",
      "Core PCE Price Index": "미국 근원 PCE 물가지수",
      "Initial Jobless Claims": "미국 신규 실업수당 청구건수",
      "ISM Manufacturing PMI": "미국 제조업 구매관리자지수",
      "ISM Services PMI": "미국 서비스업 구매관리자지수",
      "Employment Cost Index": "미국 고용비용지수",
"Construction Spending": "미국 건설지출",
"Factory Orders": "미국 공장주문",
"JOLTS Job Openings": "미국 구인·이직 보고서(JOLTS)",
    };

   const rawEventName = String(event.name ?? "");

const treasuryAuctionMatch = rawEventName.match(
  /Treasury\s+(\d+)-Week Bill Auction/i
);

const eventName =
  eventNames[rawEventName] ??
  (treasuryAuctionMatch
    ? `미국 ${treasuryAuctionMatch[1]}주 만기 단기국채 입찰`
    : rawEventName.toLowerCase().includes("adp employment report")
      ? "미국 ADP 민간고용보고서"
      : rawEventName);
const name = String(event.name).toLowerCase();

const eventImpactText =
  name.includes("cpi") || name.includes("pce")
    ? "물가가 예상보다 높으면 금리 인하 기대가 약해져 금값에 하락 압력이 생길 수 있습니다. 반대로 물가가 낮으면 금값에 긍정적일 수 있습니다."
    : name.includes("payroll") || name.includes("employment") || name.includes("jolts") || name.includes("jobless") || name.includes("unemployment")
    ? "고용이 강하면 금리 인하 기대가 약해져 금값에 부담이 될 수 있습니다. 고용이 둔화되면 금값에 긍정적일 수 있습니다."
    : name.includes("fomc") || name.includes("interest rate") || name.includes("fed")
    ? "연준의 금리 결정과 향후 발언이 핵심입니다. 금리 인하 신호는 금값에 긍정적일 수 있고, 긴축 신호는 부담이 될 수 있습니다."
    : name.includes("gdp")
    ? "경제성장률이 예상보다 높으면 금리 인하 기대가 약해질 수 있습니다. 성장 둔화는 금값에 긍정적으로 작용할 수 있습니다."
    : name.includes("retail sales")
    ? "소비가 강하면 미국 경기와 금리 상승 기대를 높여 금값에 부담이 될 수 있습니다. 소비 둔화는 반대 요인이 될 수 있습니다."
    : name.includes("ism")
    ? "기업 활동이 예상보다 강하면 금리 인하 기대가 약해질 수 있습니다. 경기 둔화 신호는 금값에 긍정적일 수 있습니다."
    : "발표 결과가 미국 경기와 금리 전망에 어떤 변화를 주는지 확인해야 합니다. 금값은 달러와 국채금리 움직임에 따라 반응할 수 있습니다.";
    const releaseDate = event.release_at_utc
  ? new Date(event.release_at_utc)
  : null;

const eventDateParts = String(event.date ?? "")
  .slice(0, 10)
  .split("-");

const dateLabel =
  eventDateParts.length === 3 &&
  eventDateParts[1] &&
  eventDateParts[2]
    ? `${Number(eventDateParts[1])}/${Number(eventDateParts[2])} ${event.time_local || "시간 미정"}`
    : releaseDate && !isNaN(releaseDate.getTime())
      ? `${releaseDate.toLocaleDateString("en-US", {
          timeZone: "Asia/Seoul",
          month: "numeric",
          day: "numeric",
        })} ${releaseDate.toLocaleTimeString("ko-KR", {
          timeZone: "Asia/Seoul",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })}`
      : "시간 미정";
    const importance =
  event.impact?.toLowerCase() === "high"
    ? "중요"
    : "보통";

    return (
     <div
  className="event-card"
  key={`${event.date}-${event.name}-${index}`}
  onClick={() => setSelectedEvent(event)}
  style={{ cursor: "pointer" }}
>
       <div
  className="event-time"
  style={{
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: "3px",
  }}
>
  <span>{dateLabel}</span>
  <span style={{ fontSize: "12px" }}>(발표예정)</span>
</div>

        <div className="event-main">
          <strong>{eventName}</strong>
          <span>
            {eventImpactText}
          </span>
        </div>

        <div className="event-risk medium">{importance}</div>
      </div>
    );
  })
) : (
  <div className="event-card">
    <div className="event-time">--</div>
    <div className="event-main">
      <strong>경제 일정</strong>
      <span>현재 예정된 주요 경제 일정이 없습니다.</span>
    </div>
    <div className="event-risk medium">확인 중</div>
  </div>
)}

</div>


        </section>


      {/* AI BRIEFING */}
<section className="briefing">
  <div className="briefing-icon">
    ✦
  </div>

  <div>
    <div className="section-label">
      AI MARKET BRIEFING
    </div>

    <h2>
  {aiBriefing || "금 시장 상황 AI 분석 요약하기"}
</h2>

<p>
  실시간 시장 데이터를 기반으로 AI가 금 시장의 주요 움직임을 분석합니다.
</p>

    <button
      className="detail-button"
      onClick={async () => {
        setLoading(true);

        const response = await fetch("/api/ai-analysis", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            gold,
            dxy,
            us10y,
            realRate,
            fed,
          }),
        });

        const text = await response.text();

        let data: any = {};

        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          alert("AI 분석 서버에서 올바른 응답을 받지 못했습니다.");
          setLoading(false);
          return;
        }

        if (!response.ok) {
          alert(data.error ?? "AI 분석에 실패했습니다.");
          setLoading(false);
          return;
        }

        setAiAnalysis(data.analysis ?? "");
        setShowAiAnalysis(true);
        setLoading(false);
      }}
    >
      {loading ? "AI 분석 중..." : "AI 분석 보기 →"}
    </button>

   {showAiAnalysis && (
      <div className="ai-analysis-modal-overlay">
        <div className="ai-analysis-modal">

          <div className="ai-analysis-modal-header">
            <div>
              <div className="ai-analysis-modal-label">
                🧠 AI MARKET ANALYSIS
              </div>

              <h2>금 시장 분석 결과</h2>
            </div>

            <button
              className="ai-analysis-close"
              onClick={() => {
  setAiAnalysis("");
  setShowAiAnalysis(false);
}}
            >
              ×
            </button>
          </div>

         <div className="ai-analysis-modal-content">
  {aiAnalysis.split("\n").map((line, index) => {
    const isTitle = /^\d+\.\s/.test(line.trim());

    return isTitle ? (
     <h3 key={index}>{line.replace(/\*/g, "")}</h3>
    ) : (
      <p key={index}>{line.replace(/\*/g, "")}</p>
    );
  })}
</div>

          <div className="ai-analysis-modal-footer">
            실시간 시장 데이터를 기반으로 분석된 참고용 정보입니다.
          </div>

        </div>
      </div>
    )}
  </div>
</section>

      </div>


      {/* FOOTER */}
      <footer>
        GOLD RADAR · AI MARKET INTELLIGENCE

        <span>
          Data-driven analysis · Not financial advice
        </span>
      </footer>

{selectedEvent && (
  <div
    onClick={() => setSelectedEvent(null)}
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.8)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 9999,
      padding: "20px",
    }}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        background: "#15171c",
        border: "1px solid #39332a",
        borderRadius: "18px",
        padding: "28px",
        width: "100%",
        maxWidth: "650px",
        color: "#ffffff",
        maxHeight: "85vh",
        overflowY: "auto",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: "16px" }}>
        <h2>
  {(() => {
    const name = String(selectedEvent.name ?? "");
    const treasury = name.match(/Treasury\s+(\d+)-Week Bill Auction/i);

    if (treasury) {
      return `미국 ${treasury[1]}주 만기 단기국채 입찰`;
    }

    const names: Record<string, string> = {
      "Construction Spending": "미국 건설지출",
      "ISM Manufacturing PMI": "미국 제조업 구매관리자지수",
      "ISM Services PMI": "미국 서비스업 구매관리자지수",
      "Factory Orders": "미국 공장주문",
      "JOLTS Job Openings": "미국 구인·이직 보고서(JOLTS)",
      "Employment Cost Index": "미국 고용비용지수",
      "ADP Employment Report": "미국 ADP 민간고용보고서",
      "Retail Sales": "미국 소매판매",
      "GDP": "미국 국내총생산(GDP)",
      "PCE Price Index": "미국 개인소비지출(PCE) 물가지수",
      "Core PCE Price Index": "미국 근원 PCE 물가지수",
      "Initial Jobless Claims": "미국 신규 실업수당 청구건수",
    };

    return names[name] ?? name;
  })()}
</h2>
        <button onClick={() => setSelectedEvent(null)}>
          닫기 ✕
        </button>
      </div>

      <p style={{ color: "#d9a943" }}>
        {selectedEvent.date} · 한국 시간 {selectedEvent.time_local ?? "시간 미정"}
      </p>

      <hr />

      <h3>발표 정보</h3>

<div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
  <div>
    <small>예상치</small>
    <p>{selectedEvent.consensus ?? "미제공"}</p>
  </div>
  <div>
    <small>이전치</small>
    <p>{selectedEvent.prior ?? "미제공"}</p>
  </div>
  <div>
    <small>실제치</small>
    <p>{selectedEvent.actual ?? "발표 대기"}</p>
  </div>
</div>

      <hr />

      <h3>미국 공식 발표자료</h3>

{selectedEvent.source_url || selectedEvent.url ? (
  <a
    href={selectedEvent.source_url || selectedEvent.url}
    target="_blank"
    rel="noopener noreferrer"
    style={{ color: "#e2b34f" }}
  >
    미국 공식 발표자료 확인하기 ↗
  </a>
) : (
  <p>미국 공식 발표 링크가 아직 제공되지 않았습니다.</p>
)}






      <div style={{ marginTop: "24px" }}>
        <button onClick={() => setSelectedEvent(null)}>
          닫기
        </button>
      </div>
    </div>
  </div>
)}

    </main>
  );
}
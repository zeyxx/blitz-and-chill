"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

export default function ArenaMockupsPage() {
  const t = useTranslations("arenaMockups");
  const [selectedOption, setSelectedOption] = useState<"arena" | "mastery" | "stats">("arena");

  return (
    <div
      style={{
        position: "fixed",
        top: "3.5rem",
        left: 0,
        right: 0,
        bottom: 0,
        overflow: "auto",
        backgroundColor: "var(--bc-bg)",
        padding: "clamp(20px, 4vh, 48px) clamp(20px, 5vw, 56px)",
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <h1 className="t-h1" style={{ marginTop: 0, marginBottom: 32 }}>
          {t("title")}
        </h1>

        {/* Option Selector */}
        <div
          style={{
            display: "flex",
            gap: "12px",
            marginBottom: "32px",
            flexWrap: "wrap",
          }}
        >
          <button
            onClick={() => setSelectedOption("arena")}
            className={selectedOption === "arena" ? "bc-btn-solid" : "bc-btn-ghost"}
          >
            {t("option.arena")}
          </button>
          <button
            onClick={() => setSelectedOption("mastery")}
            className={selectedOption === "mastery" ? "bc-btn-solid" : "bc-btn-ghost"}
          >
            {t("option.mastery")}
          </button>
          <button
            onClick={() => setSelectedOption("stats")}
            className={selectedOption === "stats" ? "bc-btn-solid" : "bc-btn-ghost"}
          >
            {t("option.stats")}
          </button>
        </div>

        {/* Arena System Mockup */}
        {selectedOption === "arena" && (
          <div style={{ display: "grid", gap: "32px" }}>
            {/* Profile Card */}
            <div
              style={{
                border: "1px solid var(--bc-fg-whisper)",
                borderRadius: "8px",
                padding: "24px",
                backgroundColor: "var(--bc-bg-offset)",
              }}
            >
              <h2 className="t-h2" style={{ marginTop: 0 }}>
                {t("arena.profileTitle")}
              </h2>
              <div style={{ display: "grid", gap: "16px" }}>
                <div>
                  <p className="t-label" style={{ margin: "0 0 8px 0", color: "var(--bc-fg-whisper)" }}>
                    {t("arena.currentArena")}
                  </p>
                  <p style={{ margin: 0, fontSize: "18px", fontWeight: 600 }}>🏔️ {t("arena.sniperArena3")}</p>
                </div>

                <div>
                  <p className="t-label" style={{ margin: "0 0 8px 0", color: "var(--bc-fg-whisper)" }}>
                    {t("arena.progressToArena4")}
                  </p>
                  <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                    <div
                      style={{
                        flex: 1,
                        height: "8px",
                        backgroundColor: "var(--bc-fg-whisper)",
                        borderRadius: "4px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: "45%",
                          backgroundColor: "var(--bc-accent)",
                        }}
                      />
                    </div>
                    <span style={{ fontSize: "14px", minWidth: "80px" }}>78/600 {t("arena.games")}</span>
                  </div>
                  <p style={{ margin: "8px 0 0 0", fontSize: "13px", color: "var(--bc-fg-whisper)" }}>
                    ✓ {t("arena.gamesCheck")} ✓ {t("arena.accuracyCheck")}
                  </p>
                </div>

                <div>
                  <p className="t-label" style={{ margin: "0 0 8px 0", color: "var(--bc-fg-whisper)" }}>
                    {t("arena.arenaMemberStats")}
                  </p>
                  <ul style={{ margin: 0, paddingLeft: "20px", fontSize: "14px" }}>
                    <li>{t("arena.members")}</li>
                    <li>{t("arena.medianAccuracy")}</li>
                    <li>{t("arena.yourWinRate")}</li>
                  </ul>
                </div>

                <div>
                  <p className="t-label" style={{ margin: "0 0 12px 0", color: "var(--bc-fg-whisper)" }}>
                    {t("arena.leaderboard")}
                  </p>
                  <div style={{ fontSize: "13px", lineHeight: "1.6" }}>
                    <div>1. @MasterTactician (72% accuracy)</div>
                    <div>2. @SniperCode (70% accuracy)</div>
                    <div style={{ fontWeight: 600 }}>3. YOU (76% accuracy) ✨</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Post-Game Card */}
            <div
              style={{
                border: "1px solid var(--bc-fg-whisper)",
                borderRadius: "8px",
                padding: "24px",
                backgroundColor: "var(--bc-bg-offset)",
              }}
            >
              <h2 className="t-h2" style={{ marginTop: 0 }}>
                {t("arena.postGameTitle")}
              </h2>
              <div style={{ display: "grid", gap: "16px" }}>
                <p style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>✓ {t("arena.youWon")}</p>
                <div>
                  <p className="t-label" style={{ margin: "0 0 8px 0", color: "var(--bc-fg-whisper)" }}>
                    {t("arena.inArena")}
                  </p>
                  <div style={{ display: "grid", gap: "6px", fontSize: "14px" }}>
                    <div>• +1 {t("arena.win")} (78/600 toward Arena 4)</div>
                    <div>• {t("arena.accuracy")}: 79% (personal best!)</div>
                    <div>• vs. Arena avg: +8%</div>
                  </div>
                </div>
                <div>
                  <p className="t-label" style={{ margin: "0 0 8px 0", color: "var(--bc-fg-whisper)" }}>
                    {t("arena.progressToNextArena")}
                  </p>
                  <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                    <div
                      style={{
                        flex: 1,
                        height: "8px",
                        backgroundColor: "var(--bc-fg-whisper)",
                        borderRadius: "4px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: "45%",
                          backgroundColor: "var(--bc-accent)",
                        }}
                      />
                    </div>
                    <span style={{ fontSize: "14px", minWidth: "80px" }}>78/600</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Interview Questions */}
            <div
              style={{
                border: "1px solid var(--bc-accent)",
                borderRadius: "8px",
                padding: "24px",
                backgroundColor: "var(--bc-bg-offset)",
              }}
            >
              <h2 className="t-h2" style={{ marginTop: 0 }}>
                {t("interview.title")}
              </h2>
              <div style={{ display: "grid", gap: "20px" }}>
                <div>
                  <p style={{ margin: "0 0 8px 0", fontWeight: 600 }}>1. {t("interview.q1.arena")}</p>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--bc-fg-whisper)" }}>
                    {t("interview.q1.hint")}
                  </p>
                </div>
                <div>
                  <p style={{ margin: "0 0 8px 0", fontWeight: 600 }}>2. {t("interview.q2.arena")}</p>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--bc-fg-whisper)" }}>
                    {t("interview.q2.hint")}
                  </p>
                </div>
                <div>
                  <p style={{ margin: "0 0 8px 0", fontWeight: 600 }}>3. {t("interview.q3.arena")}</p>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--bc-fg-whisper)" }}>
                    {t("interview.q3.hint")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Archetype Mastery Mockup */}
        {selectedOption === "mastery" && (
          <div style={{ display: "grid", gap: "32px" }}>
            <div
              style={{
                border: "1px solid var(--bc-fg-whisper)",
                borderRadius: "8px",
                padding: "24px",
                backgroundColor: "var(--bc-bg-offset)",
              }}
            >
              <h2 className="t-h2" style={{ marginTop: 0 }}>
                {t("mastery.profileTitle")}
              </h2>
              <div style={{ display: "grid", gap: "16px" }}>
                <div>
                  <p className="t-label" style={{ margin: "0 0 8px 0", color: "var(--bc-fg-whisper)" }}>
                    {t("mastery.precisionRate")}
                  </p>
                  <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                    <div
                      style={{
                        flex: 1,
                        height: "12px",
                        backgroundColor: "var(--bc-fg-whisper)",
                        borderRadius: "6px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: "73%",
                          backgroundColor: "var(--bc-accent)",
                        }}
                      />
                    </div>
                    <span style={{ fontSize: "18px", fontWeight: 600, minWidth: "50px" }}>73%</span>
                  </div>
                  <p style={{ margin: "8px 0 0 0", fontSize: "13px", color: "var(--bc-fg-whisper)" }}>
                    {t("mastery.exceptional")}
                  </p>
                </div>

                <div>
                  <p className="t-label" style={{ margin: "0 0 8px 0", color: "var(--bc-fg-whisper)" }}>
                    {t("mastery.seasonStats")}
                  </p>
                  <ul style={{ margin: 0, paddingLeft: "20px", fontSize: "14px" }}>
                    <li>{t("mastery.tacticsFound")}</li>
                    <li>{t("mastery.puzzleAccuracy")}</li>
                    <li>{t("mastery.comebackWins")}</li>
                  </ul>
                </div>

                <div>
                  <p style={{ margin: "12px 0 8px 0", fontSize: "13px", color: "var(--bc-accent)" }}>
                    🏆 {t("mastery.streak")}
                  </p>
                  <p style={{ margin: "0 0 8px 0", fontSize: "13px", color: "var(--bc-accent)" }}>
                    📈 {t("mastery.lastWeek")}
                  </p>
                </div>
              </div>
            </div>

            <div
              style={{
                border: "1px solid var(--bc-accent)",
                borderRadius: "8px",
                padding: "24px",
                backgroundColor: "var(--bc-bg-offset)",
              }}
            >
              <h2 className="t-h2" style={{ marginTop: 0 }}>
                {t("interview.title")}
              </h2>
              <div style={{ display: "grid", gap: "20px" }}>
                <div>
                  <p style={{ margin: "0 0 8px 0", fontWeight: 600 }}>1. {t("interview.q1.mastery")}</p>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--bc-fg-whisper)" }}>
                    {t("interview.q1.hint")}
                  </p>
                </div>
                <div>
                  <p style={{ margin: "0 0 8px 0", fontWeight: 600 }}>2. {t("interview.q2.mastery")}</p>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--bc-fg-whisper)" }}>
                    {t("interview.q2.hint")}
                  </p>
                </div>
                <div>
                  <p style={{ margin: "0 0 8px 0", fontWeight: 600 }}>3. {t("interview.q3.mastery")}</p>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--bc-fg-whisper)" }}>
                    {t("interview.q3.hint")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Behavioral Stats Mockup */}
        {selectedOption === "stats" && (
          <div style={{ display: "grid", gap: "32px" }}>
            <div
              style={{
                border: "1px solid var(--bc-fg-whisper)",
                borderRadius: "8px",
                padding: "24px",
                backgroundColor: "var(--bc-bg-offset)",
              }}
            >
              <h2 className="t-h2" style={{ marginTop: 0 }}>
                {t("stats.profileTitle")}
              </h2>
              <div style={{ display: "grid", gap: "20px" }}>
                <div>
                  <p className="t-label" style={{ margin: "0 0 8px 0", color: "var(--bc-fg-whisper)" }}>
                    {t("stats.thisSeason")}
                  </p>
                  <ul style={{ margin: 0, paddingLeft: "20px", fontSize: "14px" }}>
                    <li>{t("stats.games")}</li>
                    <li>{t("stats.wins")}</li>
                    <li>{t("stats.tacticsFound")}</li>
                    <li>{t("stats.puzzleAccuracy")}</li>
                    <li>{t("stats.avgGameLength")}</li>
                  </ul>
                </div>

                <div>
                  <p className="t-label" style={{ margin: "0 0 8px 0", color: "var(--bc-fg-whisper)" }}>
                    {t("stats.vsYourArchetype")}
                  </p>
                  <div style={{ display: "grid", gap: "8px", fontSize: "14px" }}>
                    <div>{t("stats.medianWinRate")}</div>
                    <div style={{ fontWeight: 600 }}>{t("stats.yourWinRate")}</div>
                    <div>{t("stats.yourTactics")}</div>
                    <div>{t("stats.medianTactics")}</div>
                  </div>
                </div>

                <div>
                  <p style={{ margin: "8px 0", fontSize: "13px", color: "var(--bc-accent)" }}>
                    📈 {t("stats.trend")}
                  </p>
                </div>
              </div>
            </div>

            <div
              style={{
                border: "1px solid var(--bc-accent)",
                borderRadius: "8px",
                padding: "24px",
                backgroundColor: "var(--bc-bg-offset)",
              }}
            >
              <h2 className="t-h2" style={{ marginTop: 0 }}>
                {t("interview.title")}
              </h2>
              <div style={{ display: "grid", gap: "20px" }}>
                <div>
                  <p style={{ margin: "0 0 8px 0", fontWeight: 600 }}>1. {t("interview.q1.stats")}</p>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--bc-fg-whisper)" }}>
                    {t("interview.q1.hint")}
                  </p>
                </div>
                <div>
                  <p style={{ margin: "0 0 8px 0", fontWeight: 600 }}>2. {t("interview.q2.stats")}</p>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--bc-fg-whisper)" }}>
                    {t("interview.q2.hint")}
                  </p>
                </div>
                <div>
                  <p style={{ margin: "0 0 8px 0", fontWeight: 600 }}>3. {t("interview.q3.stats")}</p>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--bc-fg-whisper)" }}>
                    {t("interview.q3.hint")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Methodology */}
        <div
          style={{
            marginTop: "48px",
            paddingTop: "24px",
            borderTop: "1px solid var(--bc-fg-whisper)",
            fontSize: "13px",
            color: "var(--bc-fg-whisper)",
          }}
        >
          <p style={{ margin: 0 }}>
            <strong>{t("methodology.title")}</strong> {t("methodology.description")}
          </p>
        </div>
      </div>
    </div>
  );
}

import { describe, it, expect } from "vitest";
import {
  dailyQuestionFor, questionForDay, questionForSlot, slotKey, shouldShowQuestion,
  unlockQuestions, CURATED_QUESTIONS, NEW_PLAYER_QUIET_MS, QUESTION_SNOOZE_MS,
} from "./daily-questions";

describe("padel question card", () => {
  it("day question is the same all day and changes the next day", () => {
    const a = questionForDay(new Date(2026, 9, 30, 8));
    expect(questionForDay(new Date(2026, 9, 30, 23))).toBe(a);
    expect(questionForDay(new Date(2026, 9, 31, 8))).not.toBe(a);
  });
  it("a week has two question slots: Monday to Wednesday, then Thursday to Sunday", () => {
    // 14 Dec 2026 is a Monday.
    expect(slotKey(new Date(2026, 11, 14, 9))).toBe("2026-12-14-am");
    expect(slotKey(new Date(2026, 11, 16, 23))).toBe("2026-12-14-am");
    expect(slotKey(new Date(2026, 11, 17, 0))).toBe("2026-12-14-pm");
    expect(slotKey(new Date(2026, 11, 20, 22))).toBe("2026-12-14-pm");
    expect(slotKey(new Date(2026, 11, 21, 8))).toBe("2026-12-21-am");
  });
  it("skips already answered questions", () => {
    const d = new Date(2026, 9, 30, 9);
    const slotQ = questionForSlot(d);
    expect(dailyQuestionFor(new Set([slotQ.q.en]), d)).not.toBe(slotQ);
    expect(dailyQuestionFor(new Set(CURATED_QUESTIONS.map((q) => q.q.en)), d)).toBeNull();
  });
  it("current players get a question twice a week", () => {
    const joinedAt = new Date(2026, 9, 1).getTime();
    const show = (lastSlot: string | null, now: Date) => shouldShowQuestion({ joinedAt, lastSlot, now });
    expect(show(null, new Date(2026, 11, 14, 9))).toBe(true);
    // Answered on Monday: quiet through Wednesday, back on Thursday.
    expect(show("2026-12-14-am", new Date(2026, 11, 15, 9))).toBe(false);
    expect(show("2026-12-14-am", new Date(2026, 11, 16, 21))).toBe(false);
    expect(show("2026-12-14-am", new Date(2026, 11, 17, 9))).toBe(true);
    // Answered on Thursday: quiet until the next Monday.
    expect(show("2026-12-14-pm", new Date(2026, 11, 20, 21))).toBe(false);
    expect(show("2026-12-14-pm", new Date(2026, 11, 21, 9))).toBe(true);
    // A slot saved under the old daily timing does not block the card.
    expect(show("2026-12-15-pm", new Date(2026, 11, 15, 22))).toBe(true);
  });
  it("new players see no question for their first 3 days", () => {
    const joinedAt = new Date(2026, 11, 14, 10).getTime();
    const at = (ms: number) => shouldShowQuestion({ joinedAt, lastSlot: null, now: new Date(joinedAt + ms) });
    expect(at(0)).toBe(false);
    expect(at(NEW_PLAYER_QUIET_MS - 60_000)).toBe(false);
    expect(at(NEW_PLAYER_QUIET_MS)).toBe(true);
    expect(NEW_PLAYER_QUIET_MS).toBe(3 * 24 * 60 * 60_000);
  });
  it("No thanks hides the card for exactly one week", () => {
    const tapped = new Date(2026, 10, 23, 21).getTime();
    const sixDaysLater = new Date(tapped + 6 * 24 * 60 * 60_000);
    const weekLater = new Date(tapped + 7 * 24 * 60 * 60_000);
    const snoozedUntil = tapped + QUESTION_SNOOZE_MS;
    expect(shouldShowQuestion({ joinedAt: null, lastSlot: null, snoozedUntil, now: sixDaysLater })).toBe(false);
    expect(shouldShowQuestion({ joinedAt: null, lastSlot: null, snoozedUntil, now: weekLater })).toBe(true);
  });
  it("bank has 58 questions: 22 padel, 17 personality, 19 lifestyle", () => {
    expect(CURATED_QUESTIONS).toHaveLength(58);
    const count = (c: string) => CURATED_QUESTIONS.filter((q) => q.category === c).length;
    expect([count("padel"), count("personality"), count("lifestyle")]).toEqual([22, 17, 19]);
    expect(new Set(CURATED_QUESTIONS.map((q) => q.q.en)).size).toBe(58);
    expect(CURATED_QUESTIONS.every((q) => q.options.length === 3)).toBe(true);
  });
  it("two weeks of rotation starts never repeat", () => {
    const seen = new Set<string>();
    for (let day = 1; day <= 14; day++) {
      seen.add(questionForSlot(new Date(2026, 10, day, 9)).id);
      seen.add(questionForSlot(new Date(2026, 10, day, 20)).id);
    }
    expect(seen.size).toBe(28);
  });
  it("unlock offers unanswered questions only", () => {
    const qs = unlockQuestions(new Set(["Your ideal weekend match is…"]), 3);
    expect(qs).toHaveLength(3);
    expect(qs.map((q) => q.id)).not.toContain("weekend");
  });
  it("the three off-court depth questions come up tomorrow morning, tomorrow evening and Saturday morning", () => {
    expect(questionForSlot(new Date(2026, 10, 13, 9)).id).toBe("afternoon");
    expect(questionForSlot(new Date(2026, 10, 13, 20)).id).toBe("talkabout");
    expect(questionForSlot(new Date(2026, 10, 14, 9)).id).toBe("drawn");
  });
});

import { curatedAnswerMap, CURATED_QUESTIONS as BANK } from "./daily-questions";

describe("Me page Q&A answers", () => {
  it("counts only questions from the curated bank", () => {
    const m = curatedAnswerMap([
      { question: BANK[0].q.en, answer: BANK[0].options[0].en },
      { question: "An old AI question?", answer: "Yes" },
    ]);
    expect(m.size).toBe(1);
    expect(m.get(BANK[0].q.en)).toBe(BANK[0].options[0].en);
  });
  it("keeps the newest answer when a question appears twice (rows arrive newest first)", () => {
    const m = curatedAnswerMap([
      { question: BANK[1].q.en, answer: "new" },
      { question: BANK[1].q.en, answer: "old" },
    ]);
    expect(m.get(BANK[1].q.en)).toBe("new");
  });
});

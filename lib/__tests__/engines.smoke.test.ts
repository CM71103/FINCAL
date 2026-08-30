import { describe, it, expect } from "vitest";
import { calculateGoal, calcPostTaxCorpus } from "../goalEngine";
import { simulateCrash } from "../crashEngine";
import { calcStepUpSIP } from "../stepUpEngine";
import { calcExpenseDrag } from "../expenseEngine";
import Decimal from "decimal.js";

/**
 * Engine smoke tests — run the four lib/ engines with the app's default
 * scenario (context/ScenarioContext.tsx) and assert the numbers the UI shows.
 *
 *   npx vitest run
 *
 * Expected values were captured from live engine runs (Decimal.js,
 * precision 20, ROUND_HALF_UP). Tolerances of ±50 absorb display rounding.
 */

// App default scenario
const presentCost = 2_500_000;
const yearsToGoal = 15;
const inflationRate = 6;
const annualReturn = 12;
const expenseRatio = 1.0;
const stepUpPct = 10;
const ltcgRate = 12.5;
const crashDepth = 40;
const crashAtYear = 5;
const recoveryMonths = 14;

const num = (s: string | number) => (typeof s === "number" ? s : parseFloat(s.replace(/[^\d.]/g, "")));

describe("FinCal engines (defaults: ₹25L goal · 15 yrs · 6% infl · 12% return · 1% ER)", () => {
  const goal = calculateGoal({ presentCost, yearsToGoal, inflationRate, annualReturn, expenseRatio });
  const sip = num(goal.requiredMonthlySIP);
  const gross = num(goal.inflatedGoalValue);

  it("Depth 2 — inflates the goal to its future cost", () => {
    // 25,00,000 × 1.06^15 ≈ ₹59,91,395
    expect(gross).toBeCloseTo(59_91_395, -2);
    const manual = presentCost * Math.pow(1 + inflationRate / 100, yearsToGoal);
    expect(gross / manual).toBeCloseTo(1, 4);
  });

  it("Depth 1 — annuity-due SIP lands on the inflated goal", () => {
    expect(sip).toBeCloseTo(13_057, -2);
    expect(num(goal.effectiveReturn)).toBeCloseTo(annualReturn - expenseRatio, 5);
    expect(goal.yearByYear).toHaveLength(yearsToGoal);
    const last = goal.yearByYear[yearsToGoal - 1];
    expect(num(last.rawCorpus)).toBeCloseTo(gross, -2);
    // invested ≈ 180 × SIP, and invested + wealth = goal
    expect(num(goal.totalInvested)).toBeCloseTo(180 * sip, -2);
    expect(num(goal.totalInvested) + num(goal.wealthGained)).toBeCloseTo(gross, -2);
    // compounding crosses 50% of the goal in year 11 (48% at year 10)
    const half = goal.yearByYear.find((y) => y.goalProgress >= 50);
    expect(half?.year).toBe(11);
  });

  it("Depth 3 — expense-ratio drag over the term (0.5% vs 1.0%)", () => {
    const d = calcExpenseDrag(sip, annualReturn, yearsToGoal, 0.5, expenseRatio);
    expect(num(d.corpusLowFee)).toBeCloseTo(62_81_498, -2);
    expect(num(d.corpusHighFee)).toBeCloseTo(59_91_303, -2);
    expect(d.feeDragRaw).toBeCloseTo(2_90_194, -2);
    expect(d.feePctOfGoal).toBe("4.6%");
  });

  it("Depth 4 — pausing through the crash costs ~₹7.1L", () => {
    const c = simulateCrash(sip, { monthlyReturn: annualReturn, crashDepth, crashAtYear, recoveryMonths, years: yearsToGoal });
    expect(num(c.continuedCorpus)).toBeCloseTo(65_23_019, -2);
    expect(num(c.stoppedCorpus)).toBeCloseTo(58_09_299, -2);
    expect(num(c.advantage)).toBeCloseTo(7_13_720, -2);
    expect(c.crashData).toHaveLength(yearsToGoal * 12);
    const crashStart = crashAtYear * 12;
    const crashEnd = crashStart + 3; // engine: crashEndMonth = crashStartMonth + 3
    // pre-crash NAV = the last growth month before the dip begins
    const preCrash = c.crashData.find((d) => d.month === crashStart - 1)!.nav;
    // the crash bottom sits within the dip window and is below the pre-crash level
    const window = c.crashData.filter((d) => d.month >= crashStart - 1 && d.month <= crashEnd + recoveryMonths + 1);
    const bottom = window.reduce((a, b) => (b.nav < a.nav ? b : a));
    expect(bottom.month).toBeGreaterThanOrEqual(crashStart);
    expect(bottom.month).toBeLessThanOrEqual(crashEnd);
    expect(bottom.nav).toBeLessThan(preCrash);
    // and it recovers: a later NAV climbs back above the pre-crash level
    const recovered = c.crashData.find((d) => d.month > bottom.month && d.nav > preCrash);
    expect(recovered).toBeDefined();
  });

  it("Depth 5 — step-up SIP reaches the same corpus from a smaller start", () => {
    const target = new Decimal(presentCost).mul(new Decimal(inflationRate).div(100).plus(1).pow(yearsToGoal));
    const s = calcStepUpSIP(target, annualReturn, yearsToGoal, stepUpPct);
    expect(num(s.startingSIP)).toBeCloseTo(6_899, -2);
    expect(num(s.savings)).toBeCloseTo(4_975, -2);
    // glide is a 5-point summary: years 1, 3, 5, 10, 15
    expect(s.glide).toHaveLength(5);
    expect(s.glide[0].year).toBe(1);
    expect(s.glide[s.glide.length - 1].year).toBe(yearsToGoal);
    expect(num(s.glide[s.glide.length - 1].sip)).toBeCloseTo(26_200, -2);
  });

  it("Depth 6 — simplified LTCG with ₹1L exemption", () => {
    const t = calcPostTaxCorpus(goal.yearByYear[yearsToGoal - 1].rawCorpus, num(goal.totalInvested), ltcgRate);
    expect(num(t.taxPaid)).toBeCloseTo(4_42_637, -2);
    expect(num(t.postTax)).toBeCloseTo(55_48_758, -2);
    // invariants: postTax + tax = gross; tax = 12.5% of (gain − 1L)
    expect(num(t.postTax) + num(t.taxPaid)).toBeCloseTo(gross, -2);
    const manualTax = (gross - num(goal.totalInvested) - 100_000) * (ltcgRate / 100);
    expect(num(t.taxPaid)).toBeCloseTo(manualTax, -2);
    // exemption respected: loss → 0, gain exactly ₹1L → 0, gain ₹1L+1 → tax on the rupee above
    expect(num(calcPostTaxCorpus(200_000, 250_000, ltcgRate).taxPaid)).toBe(0);
    expect(num(calcPostTaxCorpus(300_000, 200_000, ltcgRate).taxPaid)).toBe(0);
    expect(num(calcPostTaxCorpus(300_001, 200_000, ltcgRate).taxPaid)).toBeCloseTo(0.125, -1);
  });
});

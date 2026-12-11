import { describe, expect, it } from "vitest";
import { calculateLoan, termToMonths } from "./loan";

describe("loan calculator", () => {
  it("converts years to twelve monthly payments per year", () => {
    expect(termToMonths(2, "years")).toBe(24);
    expect(termToMonths(12, "months")).toBe(12);
  });

  it("divides a zero-interest loan into equal principal payments", () => {
    const result = calculateLoan(12000, 12, 0);
    expect(result.monthlyPayment).toBe(1000);
    expect(result.totalPayment).toBe(12000);
    expect(result.totalInterest).toBe(0);
  });

  it("uses reducing-balance interest for an amortized loan", () => {
    const result = calculateLoan(100000, 12, 12);
    expect(result.monthlyPayment).toBeCloseTo(8884.88, 2);
    expect(result.totalPayment).toBeCloseTo(106618.55, 2);
    expect(result.totalInterest).toBeCloseTo(6618.55, 2);
  });

  it("finishes with a zero balance after the final monthly payment", () => {
    const result = calculateLoan(50000, 12, 10);
    expect(result.schedule).toHaveLength(12);
    expect(result.schedule[11]?.balance).toBe(0);
  });
});

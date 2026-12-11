import { useState, type FormEvent } from "react";
import { Calculator, ChevronDown } from "lucide-react";
import { calculateLoan, termToMonths, type LoanCalculation } from "@/lib/loan";

const money = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatMoney(value: number) {
  return `RWF ${money.format(value)}`;
}

const initialResult = calculateLoan(50000, 12, 10);

export function LoanCalculator() {
  const [unit, setUnit] = useState<"months" | "years">("months");
  const [amount, setAmount] = useState("50000");
  const [period, setPeriod] = useState("12");
  const [rate, setRate] = useState("10");
  const [result, setResult] = useState<LoanCalculation>(initialResult);
  const [error, setError] = useState("");
  const [showSchedule, setShowSchedule] = useState(false);

  function changeUnit(nextUnit: "months" | "years") {
    setUnit(nextUnit);
    setPeriod(nextUnit === "months" ? "12" : "1");
    setShowSchedule(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const months = termToMonths(Number(period), unit);
      setResult(calculateLoan(Number(amount), months, Number(rate)));
      setError("");
      setShowSchedule(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Check your loan details and try again.");
    }
  }

  return (
    <section id="loan-calculator" className="scroll-mt-20 bg-ink py-24 text-primary-foreground">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-success">
            Loan calculator
          </p>
          <h2 className="mt-3 text-3xl font-bold text-balance sm:text-4xl">
            Know your repayments before you borrow
          </h2>
          <p className="mt-4 text-primary-foreground/70">
            Estimate your monthly payment using standard reducing-balance interest.
          </p>
        </div>

        <div className="mt-12 grid overflow-hidden rounded-3xl border border-primary-foreground/15 bg-primary-foreground/5 shadow-card lg:grid-cols-2">
          <div className="p-6 sm:p-10 lg:border-r lg:border-primary-foreground/10">
            <h3 className="text-2xl font-semibold">Enter your loan details</h3>
            <div
              className="mt-8 flex gap-8 border-b border-primary-foreground/10"
              aria-label="Repayment period unit"
            >
              {(["months", "years"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => changeUnit(option)}
                  aria-pressed={unit === option}
                  className={`-mb-px border-b-2 px-1 pb-3 text-xs font-semibold uppercase tracking-wider transition ${
                    unit === option
                      ? "border-warning text-warning"
                      : "border-transparent text-primary-foreground/60 hover:text-primary-foreground"
                  }`}
                >
                  In {option}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <CalculatorField
                id="loan-amount"
                label="Loan amount"
                value={amount}
                onChange={setAmount}
                suffix="RWF"
                min="1000"
                max="1000000000"
                step="1000"
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <CalculatorField
                  id="loan-period"
                  label="Repayment period"
                  value={period}
                  onChange={setPeriod}
                  suffix={unit === "months" ? "Months" : "Years"}
                  min="1"
                  max={unit === "months" ? "360" : "30"}
                  step="1"
                />
                <CalculatorField
                  id="interest-rate"
                  label="Annual interest rate"
                  value={rate}
                  onChange={setRate}
                  suffix="%"
                  min="0"
                  max="100"
                  step="0.1"
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-warning">
                  {error}
                </p>
              )}
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-success px-6 py-3.5 font-semibold text-success-foreground shadow-glow transition hover:opacity-90"
              >
                <Calculator className="size-5" /> Calculate loan
              </button>
            </form>
          </div>

          <div className="flex flex-col p-6 sm:p-10" aria-live="polite">
            <h3 className="text-2xl font-semibold">Your estimated repayment</h3>
            <div className="mt-8 rounded-2xl border border-primary-foreground/15 bg-primary-foreground/10 p-6">
              <p className="text-sm text-primary-foreground/70">Monthly repayment</p>
              <p className="mt-2 break-words text-3xl font-bold sm:text-4xl">
                {formatMoney(result.monthlyPayment)}
              </p>
            </div>
            <dl className="mt-7 space-y-5">
              <div className="flex items-center justify-between gap-4 border-b border-primary-foreground/10 pb-5">
                <dt className="text-sm text-primary-foreground/70">Total amount to pay</dt>
                <dd className="text-right font-semibold">{formatMoney(result.totalPayment)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-sm text-primary-foreground/70">Total interest paid</dt>
                <dd className="text-right font-semibold">{formatMoney(result.totalInterest)}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => setShowSchedule((visible) => !visible)}
              aria-expanded={showSchedule}
              aria-controls="loan-schedule"
              className="mx-auto mt-8 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4 hover:text-success"
            >
              {showSchedule ? "Hide" : "Show"} loan schedule
              <ChevronDown
                className={`size-4 transition-transform ${showSchedule ? "rotate-180" : ""}`}
              />
            </button>
          </div>
        </div>

        {showSchedule && (
          <div
            id="loan-schedule"
            className="mt-6 overflow-hidden rounded-3xl border border-primary-foreground/15 bg-primary-foreground/5"
          >
            <div className="max-h-96 overflow-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="sticky top-0 bg-navy text-xs uppercase tracking-wider text-primary-foreground/60">
                  <tr>
                    <th className="px-6 py-4 font-medium">Month</th>
                    <th className="px-6 py-4 text-right font-medium">Payment</th>
                    <th className="px-6 py-4 text-right font-medium">Principal</th>
                    <th className="px-6 py-4 text-right font-medium">Interest</th>
                    <th className="px-6 py-4 text-right font-medium">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary-foreground/10">
                  {result.schedule.map((row) => (
                    <tr key={row.month}>
                      <td className="px-6 py-4">{row.month}</td>
                      <td className="px-6 py-4 text-right">{formatMoney(row.payment)}</td>
                      <td className="px-6 py-4 text-right">{formatMoney(row.principal)}</td>
                      <td className="px-6 py-4 text-right">{formatMoney(row.interest)}</td>
                      <td className="px-6 py-4 text-right">{formatMoney(row.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-primary-foreground/50">
          This estimate excludes fees and insurance. Final rates and terms are confirmed by your
          cooperative.
        </p>
      </div>
    </section>
  );
}

type CalculatorFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  suffix: string;
  min: string;
  max: string;
  step: string;
};

function CalculatorField({
  id,
  label,
  value,
  onChange,
  suffix,
  min,
  max,
  step,
}: CalculatorFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-primary-foreground/80">
        {label}
      </label>
      <div className="flex items-center rounded-xl border border-primary-foreground/20 bg-navy/30 focus-within:border-success focus-within:ring-4 focus-within:ring-success/15">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          required
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-primary-foreground outline-none"
        />
        <span className="pr-4 text-sm text-primary-foreground/50">{suffix}</span>
      </div>
    </div>
  );
}

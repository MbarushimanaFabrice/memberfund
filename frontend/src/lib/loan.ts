export type LoanScheduleRow = {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
};

export type LoanCalculation = {
  monthlyPayment: number;
  totalPayment: number;
  totalInterest: number;
  schedule: LoanScheduleRow[];
};

export function termToMonths(value: number, unit: "months" | "years") {
  return unit === "years" ? value * 12 : value;
}

export function calculateLoan(
  amount: number,
  months: number,
  annualInterestRate: number,
): LoanCalculation {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Enter a loan amount greater than zero.");
  }
  if (!Number.isInteger(months) || months < 1 || months > 360) {
    throw new Error("Choose a repayment period between 1 and 360 months.");
  }
  if (!Number.isFinite(annualInterestRate) || annualInterestRate < 0 || annualInterestRate > 100) {
    throw new Error("Enter an annual interest rate between 0% and 100%.");
  }

  const monthlyRate = annualInterestRate / 100 / 12;
  const growth = (1 + monthlyRate) ** months;
  const monthlyPayment = monthlyRate === 0
    ? amount / months
    : (amount * monthlyRate * growth) / (growth - 1);

  let balance = amount;
  let totalPayment = 0;
  const schedule: LoanScheduleRow[] = [];

  for (let month = 1; month <= months; month += 1) {
    const interest = balance * monthlyRate;
    const principal = month === months ? balance : monthlyPayment - interest;
    const payment = principal + interest;
    balance = Math.max(0, balance - principal);
    totalPayment += payment;
    schedule.push({ month, payment, principal, interest, balance });
  }

  return {
    monthlyPayment,
    totalPayment,
    totalInterest: totalPayment - amount,
    schedule,
  };
}

import type { Tenge } from "../money";
import { calculateEmployeeMonth } from "./employee";
import { calculateEmployerMonth } from "./employer";
import type { PayrollParams } from "./params";
import { DEFAULT_MONTH_CONTEXT, type MonthContext, type MonthResult } from "./types";

/**
 * Both sides of one month for a given gross salary: what the employee takes home and what the
 * employer really pays. This is the function the salary tool calls.
 */
export function calculateMonth(
  gross: Tenge,
  params: PayrollParams,
  context: Partial<MonthContext> = {},
): MonthResult {
  const resolved = { ...DEFAULT_MONTH_CONTEXT, ...context };
  const employee = calculateEmployeeMonth(gross, params, resolved);
  const employer = calculateEmployerMonth(gross, params, employee, {
    isHireOrDismissalMonth: resolved.isHireOrDismissalMonth,
  });
  return {
    gross,
    net: employee.net,
    employerTotalCost: employer.totalCost,
    employee,
    employer,
  };
}

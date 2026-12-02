import type { ToolModule } from "../types";
import kk from "./messages/kk.json";
import ru from "./messages/ru.json";
import { SalaryCalculator } from "./SalaryCalculator";

/** Which year's verified rules this tool calculates with. */
export const SALARY_RULES_YEAR = 2026;

export const salary: ToolModule<"salary", typeof ru> = {
  id: "salary",
  requiredProfileFields: ["income.amount", "income.basis"],
  supportedEmployment: ["employee"],
  rulesYear: SALARY_RULES_YEAR,
  messages: { ru, kk },
  Component: SalaryCalculator,
};

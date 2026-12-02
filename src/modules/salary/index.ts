import type { ToolModule } from "../types";
import { HowCalculated } from "./HowCalculated";
import { SALARY_RULES_YEAR } from "./constants";
import kk from "./messages/kk.json";
import ru from "./messages/ru.json";
import { SalaryCalculator } from "./SalaryCalculator";

export const salary: ToolModule<"salary", typeof ru> = {
  id: "salary",
  // What the calculator reads from the profile. The gate checks these before showing the tool.
  requiredProfileFields: ["income.amount", "income.basis", "assumptions.baseDeductionApplied"],
  supportedEmployment: ["employee"],
  rulesYear: SALARY_RULES_YEAR,
  messages: { ru, kk },
  Component: SalaryCalculator,
  About: HowCalculated,
};

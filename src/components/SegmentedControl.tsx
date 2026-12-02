/**
 * A pill-shaped choice between a few options ("before taxes" / "take-home"). Real radio inputs
 * underneath (keyboard arrows, screen readers, form semantics), restyled; the native circles are
 * visually hidden and the focus ring is drawn on the pill.
 */
export function SegmentedControl<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-semibold">{legend}</legend>
      {/* Options share the width evenly; when they do not fit side by side they stack, full width. */}
      <div
        className="bg-accent-soft grid gap-1 rounded-2xl p-1"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 11rem), 1fr))" }}
      >
        {options.map((option) => (
          <label key={option.value} className="relative cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="peer-checked:bg-accent peer-checked:text-accent-foreground peer-focus-visible:outline-focus block min-h-11 rounded-xl px-4 py-2.5 text-center font-medium peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

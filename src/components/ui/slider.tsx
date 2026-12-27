import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { Label } from "./label";

export interface SliderProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  valueLabel?: string;
}

const Slider = forwardRef<HTMLInputElement, SliderProps>(
  ({ className, label, valueLabel, id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    return (
      <div className="w-full">
        {label || valueLabel ? (
          <div className="mb-1.5 flex items-center justify-between gap-2">
            {label ? (
              <Label htmlFor={inputId}>{label}</Label>
            ) : (
              <span />
            )}
            {valueLabel ? (
              <span className="text-sm tabular-nums text-muted-foreground">{valueLabel}</span>
            ) : null}
          </div>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          type="range"
          className={cn(
            "h-2 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-primary [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary",
            className,
          )}
          {...props}
        />
      </div>
    );
  },
);
Slider.displayName = "Slider";

export { Slider };

import { forwardRef, ReactNode, useId } from "react";
import { Input, InputProps } from "@/app/_components/ui/input";

interface FormFieldProps extends InputProps {
  label: string;
  error?: string;
  labelAction?: ReactNode;
}

/** A labelled input with its validation message, ready for react-hook-form's `register`. */
const FormField = forwardRef<HTMLInputElement, FormFieldProps>(
  ({ label, error, labelAction, ...inputProps }, ref) => {
    const id = useId();
    const errorId = `${id}-error`;

    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label htmlFor={id} className="text-sm font-medium">
            {label}
          </label>
          {labelAction}
        </div>
        <Input
          ref={ref}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          {...inputProps}
        />
        {error && (
          <p id={errorId} className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  },
);
FormField.displayName = "FormField";

export default FormField;

import { type InputHTMLAttributes } from "react";
import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";

type ControlledInputProps<T extends FieldValues> = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "name"
> & {
  control: Control<T>;
  name: Path<T>;
  label?: string;
  description?: string;
  rightSlot?: React.ReactNode;
};

const ControlledInput = <T extends FieldValues>({
  control,
  name,
  label,
  description,
  type = "text",
  required = false,
  disabled = false,
  className = "",
  rightSlot,
  ...props
}: ControlledInputProps<T>) => {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState: { error } }) => (
        <div className="mb-4">
          {label && (
            <label
              htmlFor={name}
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              {label}
              {required && <span className="text-red-500 ml-1">*</span>}
            </label>
          )}

          <div className={rightSlot ? "flex items-center gap-2" : ""}>
            <input
              {...field}
              {...props}
              {...(type === "number"
                ? {
                    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                      field.onChange(e.target.valueAsNumber);
                      props.onChange?.(e);
                    },
                  }
                : {})}
              type={type}
              id={name}
              disabled={disabled}
              className={`input-field w-full ${error ? "border-red-500" : ""} ${className}`}
            />
            {rightSlot}
          </div>

          {description && (
            <p className="text-gray-500 text-xs mt-1">{description}</p>
          )}
          {error && (
            <p className="text-red-500 text-sm mt-1">{error.message}</p>
          )}
        </div>
      )}
    />
  );
};

export default ControlledInput;

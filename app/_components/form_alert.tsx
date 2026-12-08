import { cn } from "@/app/_lib/utils";

interface FormAlertProps {
  children: React.ReactNode;
  variant?: "error" | "success";
}

/** A message box for a whole form: errors are announced right away, successes politely. */
const FormAlert = ({ children, variant = "error" }: FormAlertProps) => (
  <p
    role={variant === "error" ? "alert" : "status"}
    className={cn(
      "rounded-md p-3 text-sm",
      variant === "error"
        ? "bg-destructive/10 text-destructive"
        : "bg-green-600/10 text-green-700",
    )}
  >
    {children}
  </p>
);

export default FormAlert;

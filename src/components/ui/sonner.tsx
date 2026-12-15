import { Toaster as Sonner, toast } from "sonner";
import { friendlyError, noticeLang } from "@/lib/friendly-error";

type ToasterProps = React.ComponentProps<typeof Sonner>;

// Every error notice in the app passes through here once, so a player never
// reads database or network wording, and errors stay on screen long enough to read.
const marked = toast as typeof toast & { __calm?: boolean };
if (!marked.__calm) {
  marked.__calm = true;
  const rawError = toast.error;
  toast.error = (message, data) =>
    rawError(typeof message === "string" ? friendlyError(message, noticeLang()) : message, { duration: 6500, ...data });
}

/**
 * App notices: a solid deep-green card with a gold hairline, serif title and
 * a small tinted mark per tone. Sits below the phone's clock, never under it.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      position="top-center"
      duration={4500}
      visibleToasts={2}
      offset={{ top: "calc(env(safe-area-inset-top, 0px) + 16px)" }}
      mobileOffset={{ top: "calc(env(safe-area-inset-top, 0px) + 12px)", left: 14, right: 14 }}
      toastOptions={{
        classNames: {
          toast: "app-toast",
          title: "app-toast-title",
          description: "app-toast-desc",
          actionButton: "app-toast-action",
          cancelButton: "app-toast-cancel",
          error: "app-toast-error",
          success: "app-toast-success",
          info: "app-toast-info",
          warning: "app-toast-warning",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };

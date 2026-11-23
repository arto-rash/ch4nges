import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  // One primary per screen: a solid plate in the text colour.
  primary: "bg-fill text-fill-text hover:opacity-90 disabled:opacity-40",
  // Hairline frame that fills on hover, like the Cinematic home.
  secondary: "border border-line-strong text-text hover:bg-fill hover:text-fill-text hover:border-fill disabled:opacity-40",
  ghost: "text-dim hover:text-text disabled:opacity-40",
  danger: "border border-line-strong text-danger hover:border-danger hover:bg-danger-soft disabled:opacity-40",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[10.5px] gap-2",
  md: "h-11 px-6 text-[11px] gap-3",
  lg: "h-13 px-8 text-[11.5px] gap-3",
  icon: "size-11",
};

export function buttonClass(variant: Variant = "secondary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex shrink-0 items-center justify-center font-medium tracking-[0.22em] uppercase whitespace-nowrap transition-[background,color,border-color,opacity] duration-300 select-none disabled:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
    variants[variant],
    sizes[size],
    className,
  );
}

export function Button({ variant = "secondary", size = "md", className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}

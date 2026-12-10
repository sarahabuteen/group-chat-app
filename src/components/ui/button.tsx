import type { ButtonHTMLAttributes } from "react";

// DESIGN.md: button-primary and button-secondary. 2.25rem tall, and 2.75rem
// on phones, where it's a main touch control.
const base =
  "inline-flex h-11 items-center justify-center rounded-sm px-3.5 text-sm-strong transition-colors duration-(--motion) ease-out outline-offset-2 outline-club-ink focus-visible:outline-2 disabled:opacity-60 tablet:h-9";

const variants = {
  // On a dark page the club color nearly matches the ground, so it gets
  // an edge (DESIGN.md, Dark mode).
  primary:
    "bg-club text-on-club hover:bg-club-active dark:border dark:border-club-ink",
  secondary: "border border-rule-strong bg-ground text-ink hover:bg-card",
  // DESIGN.md: a 1px danger border, never white on danger.
  danger: "border border-danger bg-ground text-danger hover:bg-danger-tint",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      className={`${base} ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export const buttonClass = (variant: keyof typeof variants = "primary") =>
  `${base} ${variants[variant]}`;

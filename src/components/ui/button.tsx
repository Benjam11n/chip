import type { ComponentProps } from "react";

const variants = {
  primary: "bg-fg text-ground hover:bg-white",
  quiet: "bg-control text-fg hover:bg-control/70",
  danger: "bg-control text-heart hover:bg-control/70",
  text: "text-dim underline-offset-4 hover:text-fg hover:underline",
};
const sizes = {
  lg: "h-14 rounded-full px-6 text-[17px] font-semibold",
  md: "h-11 rounded-full px-5 text-[15px] font-semibold",
  sm: "h-9 rounded-full px-4 text-sm font-medium",
};

export const buttonClass = (variant: keyof typeof variants, size: keyof typeof sizes = "md") =>
  `inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap transition duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 ${variants[variant]} ${sizes[size]}`;

export function Button({
  variant = "quiet",
  size = "md",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof variants; size?: keyof typeof sizes }) {
  return (
    <button className={`${buttonClass(variant, size)} ${className}`} type="button" {...props} />
  );
}

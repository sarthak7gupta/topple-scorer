import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
    // Raised buttons sit on a solid edge (the --btn-edge shadow) and sink into it when pressed.
    "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-display text-sm font-semibold tracking-wide ring-offset-background transition-[transform,box-shadow,background-color] duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [--btn-lift:4px] shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_var(--btn-lift)_0_var(--btn-edge),0_calc(var(--btn-lift)+6px)_14px_-6px_hsl(248_30%_20%/0.35)] hover:-translate-y-px hover:[--btn-lift:5px] active:translate-y-[3px] active:[--btn-lift:1px]",
    {
        variants: {
            variant: {
                default: "bg-primary text-primary-foreground [--btn-edge:hsl(var(--primary-edge))]",
                destructive: "bg-destructive text-destructive-foreground [--btn-edge:hsl(var(--destructive-edge))]",
                outline:
                    "border border-border bg-card text-foreground [--btn-edge:hsl(var(--edge))] hover:bg-accent hover:text-accent-foreground",
                secondary: "bg-secondary text-secondary-foreground [--btn-edge:hsl(var(--edge))]",
                ghost: "shadow-none hover:bg-accent hover:text-accent-foreground hover:translate-y-0 active:translate-y-0",
                link: "shadow-none text-primary underline-offset-4 hover:underline hover:translate-y-0 active:translate-y-0",
            },
            size: {
                default: "h-11 px-5 py-2",
                sm: "h-9 rounded-lg px-3 [--btn-lift:3px] hover:[--btn-lift:4px]",
                lg: "h-12 rounded-2xl px-8 text-base",
                icon: "h-10 w-10",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    }
);

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
    asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, asChild = false, ...props }, ref) => {
        const Comp = asChild ? Slot : "button";
        return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
    }
);
Button.displayName = "Button";

export { Button };

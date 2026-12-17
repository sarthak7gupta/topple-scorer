import { useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";

const steps = ["welcome", "setup", "rolling", "placing", "scoring", "topples", "controls", "analytics"];

export function Tutorial({ children }: { children: ReactElement }) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [index, setIndex] = useState(0);
    const step = steps[index];
    const last = index === steps.length - 1;

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (next) setIndex(0);
                setOpen(next);
            }}
        >
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
                <DialogHeader aria-live="polite" aria-atomic="true">
                    <DialogTitle>{t("tutorial.titlePrefix", { title: t(`tutorial.${step}.title`) })}</DialogTitle>
                    <DialogDescription>
                        {t("tutorial.step", { current: index + 1, total: steps.length })}
                        <span className="block pt-4 text-lg text-foreground">{t(`tutorial.${step}.content`)}</span>
                    </DialogDescription>
                </DialogHeader>
                <div className="flex flex-wrap justify-between gap-2">
                    <Button variant="outline" onClick={() => setIndex(index - 1)} disabled={index === 0}>
                        <ChevronLeft aria-hidden className="w-4 h-4 mr-2" />
                        {t("tutorial.previous")}
                    </Button>
                    <Button onClick={() => (last ? setOpen(false) : setIndex(index + 1))}>
                        {t(last ? "tutorial.finish" : "tutorial.next")}
                        {!last && <ChevronRight aria-hidden className="w-4 h-4 ml-2" />}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

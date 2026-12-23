import { useEffect, useRef } from "react";

/**
 * Calls `save` one second after `value` stops changing. A save still waiting
 * when the field goes away runs then, and closing the tab asks first.
 */
export function useAutosave(value: string, save: () => void) {
    const lastValue = useRef(value);
    const pending = useRef<(() => void) | null>(null);

    useEffect(() => {
        if (value !== lastValue.current) {
            lastValue.current = value;
            pending.current = save;
        }
        const timer = setTimeout(() => {
            pending.current = null;
            save();
        }, 1000);
        return () => clearTimeout(timer);
        // Only a new value restarts the timer
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);

    useEffect(() => {
        const warn = (e: BeforeUnloadEvent) => {
            if (pending.current) e.preventDefault();
        };
        window.addEventListener("beforeunload", warn);
        return () => {
            window.removeEventListener("beforeunload", warn);
            pending.current?.();
            pending.current = null;
        };
    }, []);
}

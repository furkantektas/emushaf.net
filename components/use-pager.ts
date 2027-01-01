'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, type PointerEvent, type RefObject } from 'react';

const GAP = 24;
const HYSTERESIS = 8;
const FLICK = 0.25; // px per ms
const FAR_ENOUGH = 0.33; // of a page, for a slow drag to turn it
// Critically damped spring, response 0.24s: settles without overshoot and keeps its speed when retargeted.
const OMEGA = (2 * Math.PI) / 0.24;

/** The spring solved for any moment: distance from the target and speed, in units and units per second. */
const springAt = (x0: number, v0: number, t: number) => {
    const b = v0 + OMEGA * x0;
    const decay = Math.exp(-OMEGA * t);
    return { x: (x0 + b * t) * decay, v: (b - OMEGA * (x0 + b * t)) * decay };
};

type Options = {
    stage: RefObject<HTMLDivElement | null>;
    track: RefObject<HTMLDivElement | null>;
    unit: number;
    max: number;
    /** Changes whenever the units are re-based: after a jump or a layout change. */
    base: number;
    epoch: number;
    /** As soon as a page starts to turn. */
    onStart: () => void;
    /** Once it has landed, or sooner if the next turn begins: React's work must not compete with the motion. */
    onTurn: (unit: number) => void;
    onTap: () => void;
};

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Moves the book. Position is a float in units (pages or spreads), higher is further left, as in an
 * Arabic book, so dragging right turns forward. The finger writes it directly; a spring finishes it, handed
 * to the compositor as keyframes so that it stays smooth whatever the main thread is doing.
 */
export function usePager({ stage, track, unit, max, base, epoch, onStart, onTurn, onTap }: Options) {
    const s = useRef({ pos: unit, vel: 0, target: unit, base, step: 1, pending: false, run: null as null | { animation: Animation; x0: number; v0: number; to: number } }).current;
    const drag = useRef<{ id: number; x: number; y: number; pos: number; active: boolean; at: number; lastX: number; lastAt: number; speed: number } | null>(null);
    const fingers = useRef(new Set<number>());

    const at = useCallback((pos: number) => `translate3d(${(pos - s.base) * s.step}px,0,0)`, [s]);
    const paint = useCallback(() => {
        if (track.current) track.current.style.transform = at(s.pos);
    }, [at, s, track]);

    /** Freezes a page in flight exactly where it is, keeping its speed. */
    const stop = useCallback(() => {
        const { run } = s;
        if (!run) return;
        const now = springAt(run.x0, run.v0, Number(run.animation.currentTime ?? 0) / 1000);
        s.pos = run.to + now.x;
        s.vel = now.v;
        s.run = null;
        paint();
        run.animation.cancel();
    }, [paint, s]);

    const report = useCallback(() => {
        if (!s.pending) return;
        s.pending = false;
        onTurn(s.target);
    }, [onTurn, s]);
    const latestReport = useRef(report);
    useLayoutEffect(() => {
        latestReport.current = report;
    }, [report]);

    const place = useCallback(() => {
        stop();
        s.pos = s.target;
        s.vel = 0;
        paint();
    }, [paint, s, stop]);

    const settle = useCallback(() => {
        stop();
        const x0 = s.pos - s.target;
        const v0 = s.vel;
        const frames: Keyframe[] = [];
        let t = 0;
        for (; t < 1; t += 1 / 90) {
            const { x, v } = springAt(x0, v0, t);
            frames.push({ transform: at(s.target + x) });
            if (Math.abs(x) * s.step < 0.5 && Math.abs(v) * s.step < 30) break;
        }
        place();
        if (frames.length < 2 || !track.current) return latestReport.current();
        frames.push({ transform: at(s.target) });
        const animation = track.current.animate(frames, { duration: (t + 1 / 90) * 1000, easing: 'linear' });
        const run = { animation, x0, v0, to: s.target };
        s.run = run;
        animation.onfinish = () => {
            if (s.run !== run) return;
            s.run = null;
            latestReport.current();
        };
    }, [at, place, s, stop, track]);

    const turn = useCallback(
        (next: number, animate: boolean) => {
            const target = Math.min(max, Math.max(0, next));
            const turned = target !== s.target;
            const waiting = s.pending;
            s.target = target;
            if (turned) {
                s.pending = true;
                onStart();
            }
            if (!animate || reducedMotion()) {
                place();
                report();
                if (animate) track.current?.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
                return;
            }
            settle();
            if (waiting && turned) report(); // turns in quick succession: keep the pages ahead mounted
        },
        [max, onStart, place, report, s, settle, track],
    );

    useLayoutEffect(() => {
        stop();
        drag.current = null; // a finger still down holds a position in the old units
        s.pending = false;
        s.base = base;
        s.target = unit;
        place();
        // `unit` is only authoritative when the book is re-based; in between, `s.target` leads.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [base, epoch, place, s, stop]);

    useLayoutEffect(() => {
        const el = stage.current;
        if (!el) return;
        const measure = () => {
            const flying = s.run !== null;
            stop();
            s.step = el.getBoundingClientRect().width + GAP; // not clientWidth: its rounding adds up page after page
            if (flying) settle();
            else paint();
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, [paint, s, settle, stage, stop]);

    useEffect(() => stop, [stop]);

    // While pinch-zoomed the finger pans the magnified page, so the browser gets every direction back.
    useEffect(() => {
        const viewport = window.visualViewport;
        const el = stage.current;
        if (!viewport || !el) return;
        const onResize = () => {
            el.style.touchAction = viewport.scale > 1.02 ? 'auto' : '';
        };
        viewport.addEventListener('resize', onResize);
        return () => viewport.removeEventListener('resize', onResize);
    }, [stage]);

    // A horizontal trackpad swipe turns one page, however long its momentum lasts.
    useEffect(() => {
        const el = stage.current;
        if (!el) return;
        let sum = 0;
        let locked = false;
        let quiet: ReturnType<typeof setTimeout>;
        const onWheel = (e: WheelEvent) => {
            if ((window.visualViewport?.scale ?? 1) > 1.02) return; // panning across a magnified page
            if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
            e.preventDefault();
            clearTimeout(quiet);
            quiet = setTimeout(() => {
                sum = 0;
                locked = false;
            }, 120);
            if (locked) return;
            sum += e.deltaX;
            if (Math.abs(sum) < 50) return;
            locked = true;
            turn(s.target + (sum < 0 ? 1 : -1), true);
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => {
            clearTimeout(quiet);
            el.removeEventListener('wheel', onWheel);
        };
    }, [s, stage, turn]);

    const release = () => {
        drag.current = null;
        if (s.pos !== s.target) settle();
    };

    const handlers = {
        onPointerDown(e: PointerEvent<HTMLDivElement>) {
            if (e.isPrimary) fingers.current.clear();
            fingers.current.add(e.pointerId);
            if (fingers.current.size > 1) return release();
            if (e.button !== 0 || (e.target as Element).closest('button, a')) return;
            if ((window.visualViewport?.scale ?? 1) > 1.02) return;
            stop(); // catch a page that is still moving
            s.vel = 0;
            report();
            // Past either end the position on screen is already damped; undo that, or the page jumps when caught.
            const over = s.pos < 0 ? s.pos : s.pos > max ? s.pos - max : 0;
            const pos = s.pos - over + over / (0.55 - 1.65 * Math.min(0.32, Math.abs(over)));
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, pos, active: false, at: e.timeStamp, lastX: e.clientX, lastAt: e.timeStamp, speed: 0 };
        },
        onPointerMove(e: PointerEvent<HTMLDivElement>) {
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            // The button was let go over a bar or outside the window.
            if (e.pointerType === 'mouse' && !(e.buttons & 1)) {
                fingers.current.delete(e.pointerId);
                delete e.currentTarget.dataset.dragging;
                return release();
            }
            if (!d.active) {
                const dx = Math.abs(e.clientX - d.x);
                const dy = Math.abs(e.clientY - d.y);
                if (dy > HYSTERESIS && dy > dx) return release();
                if (dx < HYSTERESIS) return;
                d.active = true;
                d.x = d.lastX = e.clientX;
                d.lastAt = e.timeStamp;
                e.currentTarget.setPointerCapture(e.pointerId);
                e.currentTarget.dataset.dragging = '';
                return;
            }
            if (e.clientX !== d.lastX) {
                d.speed = (e.clientX - d.lastX) / Math.max(4, e.timeStamp - d.lastAt);
                d.lastX = e.clientX;
                d.lastAt = e.timeStamp;
            }
            const raw = d.pos + (e.clientX - d.x) / s.step;
            const over = raw < 0 ? raw : raw > max ? raw - max : 0;
            s.pos = raw - over + (over * 0.55) / (1 + 0.55 * Math.abs(over) * 3);
            paint();
        },
        onPointerUp(e: PointerEvent<HTMLDivElement>) {
            fingers.current.delete(e.pointerId);
            delete e.currentTarget.dataset.dragging;
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            drag.current = null;
            if (!d.active) {
                if (s.pos !== s.target) settle();
                else if (e.timeStamp - d.at < 500) onTap();
                return;
            }
            const speed = e.timeStamp - d.lastAt > 50 ? 0 : d.speed;
            // A flick counts from where the book is heading, so quick flicks each turn a page; flicking back against the drag cancels it.
            const way = Math.sign(speed);
            const flick = way === Math.sign(e.clientX - d.x) ? s.target + way : s.target;
            const pulled = s.pos - s.target;
            const wanted = Math.abs(speed) > FLICK ? flick : Math.abs(pulled) > FAR_ENOUGH ? s.target + Math.sign(pulled) : s.target;
            s.vel = reducedMotion() ? 0 : (speed * 1000) / s.step;
            turn(Math.min(s.target + 1, Math.max(s.target - 1, wanted)), true);
        },
        onPointerCancel(e: PointerEvent<HTMLDivElement>) {
            fingers.current.delete(e.pointerId);
            delete e.currentTarget.dataset.dragging;
            if (drag.current?.id === e.pointerId) release();
        },
    };

    const turnBy = useCallback((delta: number, animate: boolean) => turn(s.target + delta, animate), [s, turn]);
    return { handlers, turnBy };
}

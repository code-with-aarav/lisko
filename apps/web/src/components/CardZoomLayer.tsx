import { useEffect, useState } from 'react';
import type { Card } from '@lisko/shared';
import { CardView, describeCard } from './CardView';

const HOVER_MS = 350;
const PRESS_MS = 450;
const WIDTH = 230;
const HEIGHT = 390;

interface Zoom {
  card: Card;
  x: number;
  y: number;
}

function findCard(target: EventTarget | null): Card | null {
  const el = target instanceof Element ? target.closest<HTMLElement>('[data-card]') : null;
  try {
    return el ? (JSON.parse(el.dataset.card!) as Card) : null;
  } catch {
    return null;
  }
}

/** Hover (mouse) or long-press (touch) any card anywhere to read it. One listener serves every card. */
export function CardZoomLayer() {
  const [zoom, setZoom] = useState<Zoom | null>(null);

  useEffect(() => {
    let timer = 0;
    let pressed = false; // a long-press is showing, so the tap that ends it must not play the card
    let origin = { x: 0, y: 0 };
    const hide = () => {
      window.clearTimeout(timer);
      setZoom(null);
    };
    const showLater = (e: PointerEvent, ms: number, touch: boolean) => {
      hide();
      const card = findCard(e.target);
      if (!card) return;
      origin = { x: e.clientX, y: e.clientY };
      timer = window.setTimeout(() => {
        pressed = touch;
        setZoom({ card, ...origin });
      }, ms);
    };
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') showLater(e, HOVER_MS, false);
    };
    const onDown = (e: PointerEvent) => {
      pressed = false;
      if (e.pointerType === 'touch') showLater(e, PRESS_MS, true);
      else hide();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 10) hide();
    };
    const onClick = (e: MouseEvent) => {
      if (!pressed) return;
      pressed = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const onMenu = (e: Event) => {
      if (pressed) e.preventDefault();
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') hide();
    };
    const listeners: Array<[string, EventListener]> = [
      ['pointerover', onOver as EventListener],
      ['pointerdown', onDown as EventListener],
      ['pointermove', onMove as EventListener],
      ['pointerup', onUp as EventListener],
      ['pointercancel', hide],
      ['contextmenu', onMenu],
      ['click', onClick as EventListener],
      ['scroll', hide],
      ['keydown', hide],
    ];
    for (const [type, fn] of listeners) document.addEventListener(type, fn, true);
    return () => {
      window.clearTimeout(timer);
      for (const [type, fn] of listeners) document.removeEventListener(type, fn, true);
    };
  }, []);

  if (!zoom) return null;
  const left = Math.max(8, Math.min(zoom.x + 18, window.innerWidth - WIDTH - 8));
  const top = Math.max(8, Math.min(zoom.y - HEIGHT / 2, window.innerHeight - HEIGHT - 8));
  return (
    <div
      role="tooltip"
      style={{ left, top, width: WIDTH }}
      className="lisko-zoom pointer-events-none fixed z-100 rounded-[10px] border border-white/25 bg-black/95 p-4 space-y-3 shadow-2xl"
    >
      <div className="w-[150px] mx-auto">
        <CardView card={zoom.card} fluid />
      </div>
      <p className="text-[12.5px] leading-snug text-white">{describeCard(zoom.card)}</p>
    </div>
  );
}

// Capa View de PULSE; conecta pantallas a ApiClient y conserva los flujos existentes.
// La escena del recinto y el ticket son componentes visuales; el estado de compra queda aquí.
import { FormEvent, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft, ArrowRight, BarChart3, CalendarDays, Check, CheckCircle2, ChevronDown, Clock3, CreditCard, LayoutGrid,
  MapPin, Minus, Plus, Radio, ShieldCheck, Ticket, TicketCheck, X,
} from 'lucide-react';
import { ApiClient } from './api-client';
import { createDemoSeats, demoEvent, demoPrices, demoSalesByMinute } from './demo-data';
import { PulseEvent, SalesMetrics, SeatChangedEvent, SeatItem, TicketTier } from './types';

type Screen = 'map' | 'checkout' | 'organizer' | 'ticket';
type Tier = TicketTier;

const tierLabels: Record<Tier, string> = { GENERAL: 'Pista', VIP: 'Zona VIP', BOX: 'Palco' };
const tierPrices: Record<Tier, number> = { GENERAL: 100, VIP: 250, BOX: 500 };
const seatStates: Record<SeatItem['status'], string> = { AVAILABLE: 'disponible', HELD: 'retenido', SOLD: 'vendido' };
const zoneOrder: Tier[] = ['BOX', 'VIP', 'GENERAL'];
const zoneRank: Record<Tier, number> = { BOX: 0, VIP: 1, GENERAL: 2 };
const screenLabels: Record<Screen, string> = { map: 'Mapa de asientos', checkout: 'Checkout', organizer: 'Organización', ticket: 'Tu entrada' };

function money(value: number): string {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
}

function seatPrice(seat: SeatItem, demoMode: boolean): number {
  return demoMode ? demoPrices[seat.tier] : tierPrices[seat.tier];
}

function seatName(seat: SeatItem): string {
  return `${tierLabels[seat.tier]}, fila ${seat.row}, asiento ${seat.number}`;
}

function seatPoint(seat: SeatItem, y: number): { x: number; y: number; angle: number } {
  const positions = seat.tier === 'BOX' ? 6 : seat.tier === 'VIP' ? 8 : 10;
  const seatGap = 46;
  const offset = (seat.number - (positions + 1) / 2) * seatGap;
  return { x: 500 + offset, y: y + Math.pow(offset / 260, 2) * 4, angle: 90 };
}

interface SeatGlyphProps {
  seat: SeatItem;
  selected: boolean;
  seatY: number;
  heat: boolean;
  dimmed: boolean;
  wave: boolean;
  price: number;
  onActivate: (_seat: SeatItem) => void;
  onFocus: (_seat: SeatItem | null, _point?: { x: number; y: number }) => void;
}

const SeatGlyph = memo(function SeatGlyph(props: SeatGlyphProps): React.JSX.Element {
  const { seat, seatY, selected, heat, dimmed, wave, price, onActivate, onFocus } = props;
  const point = seatPoint(seat, seatY);
  const accessibleName = `${seatName(seat)}, precio ${money(price)}, estado ${selected ? 'seleccionado' : seatStates[seat.status]}`;

  function moveWithArrow(event: React.KeyboardEvent<SVGGElement>): void {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const targets = [...document.querySelectorAll<SVGGElement>('.seat-target:not([aria-disabled="true"])')];
    const current = targets.indexOf(event.currentTarget);
    const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    targets[(current + direction + targets.length) % targets.length]?.focus();
  }

  return (
    <g
      className={`seat-target seat-${seat.status.toLowerCase()}${selected ? ' seat-selected' : ''}${dimmed ? ' seat-dimmed' : ''}${heat ? ` heat-${seat.tier.toLowerCase()}` : ''}${wave ? ' seat-wave' : ''}`}
      transform={`translate(${point.x.toFixed(1)} ${point.y.toFixed(1)}) rotate(${(90 - point.angle).toFixed(1)})`}
      role="button"
      tabIndex={seat.status === 'AVAILABLE' || selected ? 0 : -1}
      aria-label={accessibleName}
      aria-pressed={selected}
      aria-disabled={seat.status !== 'AVAILABLE' && !selected}
      data-zone={seat.tier}
      data-row={seat.row}
      onClick={() => (seat.status === 'AVAILABLE' || selected) && onActivate(seat)}
      onFocus={() => onFocus(seat)}
      onBlur={() => onFocus(null)}
      onMouseEnter={(event) => onFocus(seat, { x: event.clientX, y: event.clientY })}
      onMouseLeave={() => onFocus(null)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); (seat.status === 'AVAILABLE' || selected) && onActivate(seat); }
        moveWithArrow(event);
      }}
    >
      <g className="seat-lift">
        <circle className="seat-hit" r="22" />
        <path className="seat-body" d="M -8 -5 Q -8 -7 -6 -7 H6 Q8 -7 8 -5 V6 Q8 8 6 8 H-6 Q-8 8 -8 6 Z" />
        <path className="seat-back" d="M -3 -3 V0 Q0 1 3 0 V-3 M -5 -2 V2 H5 V-2 M -4 2 V5 M4 2 V5" />
        {selected && <path className="seat-check" d="M 5 -10 l2 2 4 -5" />}
      </g>
      <title>{accessibleName}</title>
    </g>
  );
});

interface SeatMapProps {
  event: PulseEvent;
  seats: SeatItem[];
  selectedSeatIds: string[];
  demoMode: boolean;
  isLoading: boolean;
  notice: string;
  onSelect: (_seat: SeatItem) => void;
  onCheckout: () => void;
  onClearNotice: () => void;
}

function SeatMapView(props: SeatMapProps): React.JSX.Element {
  const { event, seats, selectedSeatIds, demoMode, isLoading, notice, onSelect, onCheckout, onClearNotice } = props;
  const prefersReducedMotion = useReducedMotion();
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [focusedZone, setFocusedZone] = useState<Tier | null>(null);
  const [heat, setHeat] = useState(false);
  const [bestCount, setBestCount] = useState(2);
  const [bestMessage, setBestMessage] = useState('');
  const [bestPulse, setBestPulse] = useState<string[]>([]);
  const [lastChosen, setLastChosen] = useState<SeatItem | null>(null);
  const [hovered, setHovered] = useState<SeatItem | null>(null);
  const [mobileTicket, setMobileTicket] = useState<'mini' | 'half' | 'full'>('mini');
  const mapRef = useRef<HTMLDivElement>(null);
  const mapViewportRef = useRef<HTMLDivElement>(null);
  const [mapViewportSize, setMapViewportSize] = useState({ width: 0, height: 0 });
  const tipRef = useRef<HTMLDivElement>(null);
  const suppressSeatClick = useRef(false);
  const gestureRef = useRef({ pointers: new Map<number, { x: number; y: number }>(), pinchDistance: 0, pinchZoom: 1, dragX: 0, dragY: 0, startPan: { x: 0, y: 0 }, startScrollLeft: 0 });
  const selected = useMemo(() => seats.filter((seat) => selectedSeatIds.includes(seat.id)), [seats, selectedSeatIds]);
  const total = selected.reduce((sum, seat) => sum + seatPrice(seat, demoMode), 0);
  const available = seats.filter((seat) => seat.status === 'AVAILABLE').length;
  const rowKey = (seat: SeatItem) => `${seat.tier}-${seat.row}`;

  useEffect(() => {
    const viewport = mapViewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(([entry]) => setMapViewportSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const mapLayout = useMemo(() => {
    let nextZoneTop = 12;
    const zoneHeadings = new Map<Tier, number>();
    const seatRows = new Map<string, number>();
    zoneOrder.forEach((zone) => {
      const rows = [...new Set(seats.filter((seat) => seat.tier === zone).map((seat) => seat.row))].sort((a, b) => a - b);
      if (!rows.length) return;
      zoneHeadings.set(zone, nextZoneTop + 18);
      const firstSeatY = nextZoneTop + 18 + 14 + 12;
      rows.forEach((row, index) => seatRows.set(`${zone}-${row}`, firstSeatY + index * 24));
      nextZoneTop = firstSeatY + (rows.length - 1) * 24 + 31;
    });
    return { zoneHeadings, seatRows, height: Math.max(24, nextZoneTop - 6) };
  }, [seats]);
  const heightFitWidth = mapViewportSize.height * 500 / mapLayout.height;
  const naturalSeatWidth = mapViewportSize.width < 420 ? 500 : 0;
  const svgWidth = mapViewportSize.width ? Math.max(naturalSeatWidth, Math.min(mapViewportSize.width * .96, heightFitWidth, 650)) : 500;

  useEffect(() => {
    const viewport = mapViewportRef.current;
    if (!viewport) return;
    if (zoom > 1) viewport.scrollLeft = 0;
    else if (svgWidth > viewport.clientWidth) viewport.scrollLeft = (svgWidth - viewport.clientWidth) / 2;
  }, [svgWidth, mapViewportSize.width, zoom]);

  useEffect(() => {
    function closeZoom(event: KeyboardEvent): void { if (event.key === 'Escape') { setFocusedZone(null); setZoom(1); setPan({ x: 0, y: 0 }); } }
    window.addEventListener('keydown', closeZoom);
    return () => window.removeEventListener('keydown', closeZoom);
  }, []);

  function updateSpotlight(event: React.PointerEvent<HTMLDivElement>): void {
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--pointer-x', `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty('--pointer-y', `${event.clientY - bounds.top}px`);
    const gesture = gestureRef.current;
    if (!gesture.pointers.has(event.pointerId)) return;
    gesture.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const activePointers = [...gesture.pointers.values()];
    if (activePointers.length === 2 && gesture.pinchDistance > 0) {
      const dx = activePointers[0].x - activePointers[1].x;
      const dy = activePointers[0].y - activePointers[1].y;
      const distance = Math.hypot(dx, dy);
      setZoom(Math.min(2.5, Math.max(1, gesture.pinchZoom * distance / gesture.pinchDistance)));
      suppressSeatClick.current = true;
      return;
    }
    if (activePointers.length === 1 && (zoom > 1 || svgWidth > (mapViewportRef.current?.clientWidth ?? 0)) && (event.pointerType === 'touch' || event.buttons === 1)) {
      const viewport = mapViewportRef.current;
      if (!viewport) return;
      const horizontalOverflow = svgWidth * zoom - viewport.clientWidth;
      const limitX = Math.max(0, horizontalOverflow / 2);
      const limitY = Math.max(0, (svgWidth * mapLayout.height / 500 * zoom - viewport.clientHeight) / 2);
      const moveX = event.clientX - gesture.dragX;
      const moveY = event.clientY - gesture.dragY;
      if (zoom === 1 && svgWidth > viewport.clientWidth) viewport.scrollLeft = Math.max(0, Math.min(horizontalOverflow, gesture.startScrollLeft - moveX));
      else setPan({ x: Math.max(-limitX, Math.min(limitX, gesture.startPan.x + moveX)), y: Math.max(-limitY, Math.min(limitY, gesture.startPan.y + moveY)) });
      if (Math.hypot(moveX, moveY) > 8) suppressSeatClick.current = true;
    }
    if (activePointers.length === 1 && event.pointerType === 'mouse' && event.buttons === 1) {
      const dx = Math.max(-2.2, Math.min(2.2, (event.clientX - gesture.dragX) / 55));
      const dy = Math.max(-2.2, Math.min(2.2, (gesture.dragY - event.clientY) / 55));
      event.currentTarget.style.setProperty('--tilt-x', `${dy}deg`);
      event.currentTarget.style.setProperty('--tilt-y', `${dx}deg`);
    }
  }

  function beginMapGesture(event: React.PointerEvent<HTMLDivElement>): void {
    if ((event.target as Element).closest('.seat-target, button')) return;
    const gesture = gestureRef.current;
    gesture.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    gesture.dragX = event.clientX;
    gesture.dragY = event.clientY;
    gesture.startPan = pan;
    gesture.startScrollLeft = mapViewportRef.current?.scrollLeft ?? 0;
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* El navegador puede cancelar la captura al iniciar un gesto táctil. */ }
    if (gesture.pointers.size === 2) {
      const points = [...gesture.pointers.values()];
      gesture.pinchDistance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      gesture.pinchZoom = zoom;
    }
  }

  function endMapGesture(event: React.PointerEvent<HTMLDivElement>): void {
    gestureRef.current.pointers.delete(event.pointerId);
    if (gestureRef.current.pointers.size < 2) gestureRef.current.pinchDistance = 0;
    if (gestureRef.current.pointers.size === 1) {
      const remaining = [...gestureRef.current.pointers.values()][0];
      gestureRef.current.dragX = remaining.x;
      gestureRef.current.dragY = remaining.y;
      gestureRef.current.startPan = pan;
      gestureRef.current.startScrollLeft = mapViewportRef.current?.scrollLeft ?? 0;
    }
    if (!gestureRef.current.pointers.size) {
      event.currentTarget.style.setProperty('--tilt-x', '0deg');
      event.currentTarget.style.setProperty('--tilt-y', '0deg');
      window.setTimeout(() => { suppressSeatClick.current = false; }, 180);
    }
  }

  const focusSeat = useCallback((seat: SeatItem | null, point?: { x: number; y: number }): void => {
    setHovered(seat);
    if (seat && point) window.requestAnimationFrame(() => {
      if (!tipRef.current || !mapRef.current) return;
      const bounds = mapRef.current.getBoundingClientRect();
      tipRef.current.style.setProperty('--tip-x', `${Math.max(16, Math.min(bounds.width - 210, point.x - bounds.left + 16))}px`);
      tipRef.current.style.setProperty('--tip-y', `${Math.max(80, Math.min(bounds.height - 130, point.y - bounds.top - 54))}px`);
    });
  }, []);

  const activateSeat = useCallback((seat: SeatItem): void => {
    if (suppressSeatClick.current) { suppressSeatClick.current = false; return; }
    onSelect(seat);
    setLastChosen(seat);
    setMobileTicket('half');
  }, [onSelect]);

  function chooseBestSeats(): void {
    const groups = new Map<string, SeatItem[]>();
    seats.filter((seat) => seat.status === 'AVAILABLE').forEach((seat) => {
      groups.set(rowKey(seat), [...(groups.get(rowKey(seat)) ?? []), seat]);
    });
    const candidates = [...groups.values()].flatMap((row) => {
      const ordered = [...row].sort((a, b) => a.number - b.number);
      return ordered.slice(0, Math.max(0, ordered.length - bestCount + 1)).map((_, index) => ordered.slice(index, index + bestCount));
    }).filter((group) => group.length === bestCount && group.every((seat, index) => index === 0 || seat.number === group[index - 1].number + 1));
    const best = candidates.sort((a, b) => zoneRank[a[0].tier] - zoneRank[b[0].tier] || a[0].row - b[0].row || a[0].number - b[0].number)[0];
    if (!best) { setBestMessage(`No encontramos ${bestCount} asientos contiguos disponibles.`); setBestPulse([]); return; }
    const ids = best.map((seat) => seat.id);
    setBestMessage(`${bestCount} lugares contiguos en ${tierLabels[best[0].tier]}.`);
    setBestPulse(ids);
    window.setTimeout(() => setBestPulse([]), prefersReducedMotion ? 1 : 900);
    best.filter((seat) => !selectedSeatIds.includes(seat.id)).forEach(onSelect);
    setMobileTicket('half');
  }

  function setZone(zone: Tier): void {
    const nextZone = focusedZone === zone ? null : zone;
    setFocusedZone(nextZone);
    setZoom(nextZone ? 1.5 : 1);
    setPan({ x: 0, y: 0 });
  }

  function changeZoom(delta: number): void {
    const next = Math.max(1, Math.min(2.5, zoom + delta));
    setZoom(next);
    if (next === 1) setPan({ x: 0, y: 0 });
  }

  return (
    <section className="map-screen">
      {notice && <div className="scene-notice" role="status"><span>{notice}</span><button aria-label="Cerrar aviso" onClick={onClearNotice}><X size={17} /></button></div>}
      <div className="map-heading"><div><h1>Encuentra <i>tu</i> lugar</h1><p>{event.name}<span aria-hidden="true"> · </span>{event.venue}</p></div><div className="map-count"><b>{available}</b><span>lugares libres</span></div></div>
      <div className="map-tools"><div className="zone-controls" aria-label="Acercar a una zona">{zoneOrder.map((zone) => <button key={zone} className={focusedZone === zone ? 'zone-active' : ''} onClick={() => setZone(zone)}>{tierLabels[zone]}</button>)}{focusedZone && <button className="reset-camera" onClick={() => { setFocusedZone(null); setZoom(1); setPan({ x: 0, y: 0 }); }}>Vista completa <span>Esc</span></button>}</div><button className={`heat-toggle${heat ? ' heat-on' : ''}`} aria-pressed={heat} onClick={() => setHeat((current) => !current)}>Precio por zona</button></div>
      <div className="map-stage" ref={mapRef} onPointerMove={updateSpotlight} onPointerDown={beginMapGesture} onPointerUp={endMapGesture} onPointerCancel={endMapGesture}>
        <div className="stage-light" aria-hidden="true" />
        <div className="stage-halo" aria-hidden="true" />
        <div className="map-zoom-tools" aria-label="Controles de zoom"><button aria-label="Alejar mapa" disabled={zoom <= 1} onClick={() => changeZoom(-.25)}><Minus size={18} /></button><output aria-live="polite">{Math.round(zoom * 100)}%</output><button aria-label="Acercar mapa" disabled={zoom >= 2.5} onClick={() => changeZoom(.25)}><Plus size={18} /></button></div>
        <div className="stage-screen">
          <video className="stage-video" src="/videos/escenario-pulse.mp4" autoPlay muted playsInline preload="metadata" aria-label="Video del escenario" onTimeUpdate={(event) => { if (event.currentTarget.currentTime >= 45) event.currentTarget.currentTime = 0; }} onEnded={(event) => { event.currentTarget.currentTime = 0; void event.currentTarget.play(); }} />
          <div className="stage-video-title">Escenario</div>
        </div>
        <div className={`map-viewport${svgWidth > mapViewportSize.width ? ' map-overflow' : ''}`} ref={mapViewportRef}>
          <motion.div className="map-camera" style={{ width: `${svgWidth}px` }} animate={{ x: pan.x, y: pan.y + (focusedZone ? -zoneRank[focusedZone] * 30 : 0), scale: zoom }} transition={prefersReducedMotion ? { duration: .15 } : { type: 'spring', stiffness: 105, damping: 22 }}>
          <motion.svg className="seat-map-svg" style={{ width: '100%' }} viewBox={`0 0 500 ${mapLayout.height}`} preserveAspectRatio="xMidYMid meet" role="group" aria-label="Mapa de asientos por zona, fila y número" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: prefersReducedMotion ? .15 : .58, ease: [.23, 1, .32, 1] }}>
            <defs>
              <radialGradient id="room-light"><stop offset="0" stopColor="#e9b8dc" stopOpacity=".26" /><stop offset=".48" stopColor="#b98bb0" stopOpacity=".12" /><stop offset="1" stopColor="#b98bb0" stopOpacity="0" /></radialGradient>
              <linearGradient id="stage-gradient" x1="0" x2="1"><stop stopColor="#b98bb0" /><stop offset="1" stopColor="#e9b8dc" /></linearGradient>
              <pattern id="held-pattern" width="5" height="5" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#845d50" /><path d="M0 0V5" stroke="#f2b893" strokeOpacity=".7" strokeWidth="2" /></pattern>
            </defs>
            <g transform="translate(-250 0)">
            <ellipse className="room-wash" cx="500" cy="22" rx="490" ry="495" fill="url(#room-light)" />
            {[178, 266, 358, 454].map((radius) => <path key={radius} className="row-arc" d={`M ${500 - radius} ${22 + radius * .34} A ${radius} ${radius} 0 0 1 ${500 + radius} ${22 + radius * .34}`} />)}
            <g className="seat-layer" aria-live="off">
              {seats.map((seat) => <SeatGlyph key={seat.id} seat={seat} seatY={mapLayout.seatRows.get(`${seat.tier}-${seat.row}`) ?? 40} selected={selectedSeatIds.includes(seat.id)} heat={heat} dimmed={Boolean(focusedZone && seat.tier !== focusedZone)} price={seatPrice(seat, demoMode)} wave={bestPulse.includes(seat.id) || Boolean(lastChosen && seat.tier === lastChosen.tier && Math.abs(seat.row - lastChosen.row) <= 1)} onActivate={activateSeat} onFocus={focusSeat} />)}
            </g>
            <g className="zone-tap" role="group" aria-label="Zonas y precios">
              {zoneOrder.map((zone) => mapLayout.zoneHeadings.has(zone) && <text key={zone} x="500" y={mapLayout.zoneHeadings.get(zone)} textAnchor="middle" onClick={() => setZone(zone)} onDoubleClick={() => { setPan({ x: 0, y: 0 }); setFocusedZone(zone); setZoom(2); }}>{tierLabels[zone]}　·　{money(demoMode ? demoPrices[zone] : tierPrices[zone])}</text>)}
            </g>
            <g className="row-labels" aria-hidden="true">{seats.filter((seat) => seat.number === 1).map((seat) => { const seatY = mapLayout.seatRows.get(`${seat.tier}-${seat.row}`) ?? 40; const point = seatPoint(seat, seatY); const row = String.fromCharCode(64 + seat.row); const width = seat.tier === 'BOX' ? 6 : seat.tier === 'VIP' ? 8 : 10; const edge = (width - 1) * 46 / 2 + 20; return <g key={`${seat.tier}-${seat.row}`}><text x={500 - edge} y={point.y + 4} textAnchor="middle">{row}</text><text x={500 + edge} y={point.y + 4} textAnchor="middle">{row}</text></g>; })}</g>
            </g>
          </motion.svg>
          </motion.div>
        </div>
        {hovered && <div className="seat-tooltip" ref={tipRef} role="status" onMouseEnter={() => setHovered(hovered)}>
          <div className="tooltip-view" aria-hidden="true"><i /><i /><i /><span /></div>
          <div><b>{tierLabels[hovered.tier]}</b><span>Fila {hovered.row} · Asiento {hovered.number}</span><strong>{money(seatPrice(hovered, demoMode))}</strong></div>
        </div>}
        <div className="map-status" aria-label="Disponibilidad"><span><i className="status-dot free" /> Libre</span><span><i className="status-dot held" /> Retenido</span><span><i className="status-dot sold" /> Vendido</span><span><i className="status-dot chosen" /> Elegido</span></div>
      </div>
      {isLoading && <div className="scene-loading" role="status"><span /> Preparando el recinto…</div>}
      {seats.length === 0 && !isLoading && <div className="scene-empty"><h2>La sala aún está vacía</h2><p>Cuando se publiquen localidades, podrás elegirlas aquí.</p></div>}
      {demoMode && <p className="demo-caption"><Radio size={14} /> Demostración con inventario simulado</p>}
      <aside className={`ticket-inspector ticket-${mobileTicket}`} aria-label="Tu selección">
        <button className="ticket-handle" aria-label="Cambiar altura del ticket" onClick={() => setMobileTicket((value) => value === 'mini' ? 'half' : value === 'half' ? 'full' : 'mini')} onTouchStart={(event) => { event.currentTarget.dataset.startY = String(event.touches[0].clientY); }} onTouchEnd={(event) => { const start = Number(event.currentTarget.dataset.startY); const delta = event.changedTouches[0].clientY - start; if (Math.abs(delta) > 28) setMobileTicket(delta < 0 ? 'full' : 'mini'); }}><span /></button>
        <div className="ticket-top"><div><h2>Tu selección</h2><p>{selected.length ? `${selected.length} ${selected.length === 1 ? 'asiento' : 'asientos'}` : 'Elige dónde quieres estar'}</p></div><Ticket size={21} aria-hidden="true" /></div>
        <div className="ticket-best"><label htmlFor="best-count">Mejor disponible</label><div><button aria-label="Una persona menos" disabled={bestCount <= 1} onClick={() => setBestCount((count) => Math.max(1, count - 1))}><Minus size={13} /></button><output id="best-count">{bestCount} {bestCount === 1 ? 'persona' : 'personas'}</output><button aria-label="Una persona más" disabled={bestCount >= 8} onClick={() => setBestCount((count) => Math.min(8, count + 1))}><Plus size={13} /></button><button className="scan-button" onClick={chooseBestSeats}>Buscar</button></div></div>
        {bestMessage && <p className="best-message" role="status">{bestMessage}</p>}
        <div className={`ticket-lines${selected.length === 0 ? ' ticket-lines-empty' : ''}${selected.length > 5 ? ' ticket-lines-scroll' : ''}`} aria-live="polite">
          <AnimatePresence initial={false} mode="wait">
            {selected.length === 0 ? <motion.div key="empty" className="ticket-empty-state" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: prefersReducedMotion ? .1 : .2 }}>
              <svg className="empty-seat-icon" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 15h24v16c0 5-4 9-9 9h-6c-5 0-9-4-9-9V15Zm-5 5v13c0 8 6 14 14 14h6c8 0 14-6 14-14V20M19 45v6m26-6v6M20 23h24" /></svg>
              <p>Toca un asiento disponible para añadirlo.</p>
              <div className="availability-list"><b>Disponibilidad por zona</b>{zoneOrder.map((zone) => <div key={zone}><span>{tierLabels[zone]}</span><small>{seats.filter((seat) => seat.tier === zone && seat.status === 'AVAILABLE').length} libres</small><strong>{money(demoMode ? demoPrices[zone] : tierPrices[zone])}</strong></div>)}</div>
            </motion.div> : <motion.div key="selected" className="ticket-selected-list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: prefersReducedMotion ? .1 : .2 }}>
              <AnimatePresence initial={false}>{selected.map((seat) => <motion.div className="ticket-line" key={seat.id} layout initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: prefersReducedMotion ? .1 : .22, ease: [.23, 1, .32, 1] }}><span><b>{tierLabels[seat.tier]}</b><small>Fila {seat.row} · Asiento {seat.number}</small></span><strong>{money(seatPrice(seat, demoMode))}</strong><button aria-label={`Quitar ${seatName(seat)}`} onClick={() => onSelect(seat)}><X size={15} /></button></motion.div>)}</AnimatePresence>
            </motion.div>}
          </AnimatePresence>
        </div>
        <div className="ticket-total"><span>Subtotal</span><AnimatePresence mode="popLayout" initial={false}><motion.b key={total} initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -7 }} transition={{ duration: .18 }}>{money(total)}</motion.b></AnimatePresence></div>
        <button className="continue-button" disabled={!selected.length} onClick={onCheckout}>Continuar <ArrowRight size={17} /></button>
        <p className="ticket-footnote"><ShieldCheck size={14} /> Pago simulado en este recorrido</p>
      </aside>
      <div className="selection-announcer" aria-live="polite" aria-atomic="true">{lastChosen ? `${seatName(lastChosen)} ${selectedSeatIds.includes(lastChosen.id) ? 'añadido' : 'quitado'}.` : ''}</div>
    </section>
  );
}

interface CheckoutProps { event: PulseEvent; seats: SeatItem[]; demoMode: boolean; isPaying: boolean; onBack: () => void; onPay: () => Promise<void>; }

function DemoCode({ seed }: { seed: string }): React.JSX.Element {
  let hash = 2166136261;
  for (const character of seed) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  const cells = Array.from({ length: 225 }, (_, index) => ((Math.imul(hash ^ index, 2654435761) >>> 0) & 3) !== 0);
  return <svg className="demo-code" viewBox="0 0 15 15" role="img" aria-label="Código visual de demostración, no válido para ingresar">{cells.map((on, index) => on ? <rect key={index} x={index % 15} y={Math.floor(index / 15)} width="1" height="1" /> : null)}{[[0, 0], [10, 0], [0, 10]].map(([x, y]) => <g key={`${x}-${y}`}><rect className="finder" x={x} y={y} width="5" height="5" rx=".5" /><rect className="finder-core" x={x + 1} y={y + 1} width="3" height="3" rx=".3" /></g>)}</svg>;
}

function CheckoutView({ event, seats, demoMode, isPaying, onBack, onPay }: CheckoutProps): React.JSX.Element {
  const total = seats.reduce((sum, seat) => sum + seatPrice(seat, demoMode), 0);
  const [method, setMethod] = useState('test');
  const [secondsLeft, setSecondsLeft] = useState(582);
  useEffect(() => {
    // TODO: Conectar este contador visual con la expiración real de retenciones cuando la API la exponga.
    const timer = window.setInterval(() => setSecondsLeft((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const minutes = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
  const seconds = (secondsLeft % 60).toString().padStart(2, '0');
  const timeMilestone = secondsLeft === 300 || secondsLeft === 60 || secondsLeft === 0;
  const eventDate = demoMode ? 'Evento de demostración' : new Date(event.date).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
  return <section className="checkout-screen">
    <button className="back-control" onClick={onBack}><ArrowLeft size={16} /> Volver al recinto</button>
    <div className="checkout-content">
      <div className="checkout-title"><h1>{seats.length ? <>Casi es <i>tuya.</i></> : <>Tu noche,<br /><i>confirmada.</i></>}</h1><p>Revisa el boleto antes de confirmar.</p></div>
      {seats.length === 0 ? <div className="empty-ticket"><Ticket size={26} /><h2>No hay asientos en tu selección</h2><button className="continue-button" onClick={onBack}>Volver al mapa <ArrowRight size={16} /></button></div> : <>
        <div className="checkout-steps" aria-label="Pasos de compra"><span>Asientos</span><i /><span aria-current="step">Revisar</span><i /><span>Listo</span></div>
        <div className="checkout-ticket">
          <article className="paper-ticket"><div className="ticket-main"><div className="paper-head"><div><span>Entrada digital</span><h2>{event.name}</h2></div><TicketCheck size={24} /></div>
            <div className="paper-meta"><span><MapPin size={16} />{event.venue}</span><span><CalendarDays size={16} />{eventDate}</span></div>
            <div className="paper-perforation" />
            <div className="ticket-seat-list">{seats.map((seat) => <div className="checkout-seat-row" key={seat.id}><span>{tierLabels[seat.tier]} · Fila {String.fromCharCode(64 + seat.row)} · Asiento {seat.number}</span><b>{money(seatPrice(seat, demoMode))}</b></div>)}</div>
            <div className="paper-total"><span>Total</span><strong>{money(total)}</strong><small>{demoMode ? 'Sin cobro real' : 'Pago seguro'}</small></div>
          </div><aside className="ticket-stub"><DemoCode seed={`${event.id}-${seats.map((seat) => seat.id).join('-')}`} /><span>Demo · no válida</span><b>{`PULSE-${seats.length}-${Math.round(total)}`}</b></aside>
        </article></div>
        <aside className="payment-panel"><h2>Un paso más</h2><p>{demoMode ? 'El pago de esta vista es una simulación; no se solicitarán datos de tarjeta.' : 'La confirmación usa la pasarela de pago configurada para este evento.'}</p>
          <div className={`hold-clock${secondsLeft <= 60 ? ' hold-warning' : ''}`}><Clock3 size={16} /><span>Tus asientos están reservados por</span><output aria-live={timeMilestone ? 'polite' : 'off'}>{minutes}:{seconds}</output></div><div className="hold-progress"><i style={{ transform: `scaleX(${secondsLeft / 582})` }} /></div>
          <div className="payment-options" role="radiogroup" aria-label="Método de pago">{[['test','Pasarela de prueba'],['card','Tarjeta'],['pse','PSE']].map(([value,label]) => <button type="button" role="radio" aria-checked={method===value} className={method===value?'payment-option selected':'payment-option'} key={value} onClick={() => setMethod(value)}><CreditCard size={17} /><span>{label}</span><small><CheckCircle2 size={15} />{demoMode?'Simulada':'Disponible'}</small></button>)}</div>
          <div className="payment-summary"><span>Subtotal <b>{money(total)}</b></span><span>Cargos <b>{money(0)}</b></span><strong>Total <b>{money(total)}</b></strong></div>
          <button className="continue-button checkout-confirm" disabled={isPaying || !seats.length} aria-busy={isPaying} onClick={() => void onPay()}>{isPaying && <span className="checkout-spinner" aria-hidden="true" />}{isPaying ? 'Confirmando…' : 'Confirmar entrada'} {!isPaying && <ArrowRight size={17} />}</button>
          <p className="payment-note"><ShieldCheck size={15} /> Pago protegido: si recargas la página, no se te cobra dos veces.</p>
        </aside>
        <div className="mobile-checkout-bar"><span>Total<strong>{money(total)}</strong></span><button className="continue-button" disabled={isPaying} aria-busy={isPaying} onClick={() => void onPay()}>{isPaying ? 'Confirmando…' : 'Confirmar entrada'}</button></div>
      </>}
    </div>
  </section>;
}

interface OrganizerProps { event: PulseEvent; seats: SeatItem[]; sales: SalesMetrics; liveSales: number[]; demoMode: boolean; onMap: () => void; }

function OrganizerView({ event, seats, sales, liveSales, demoMode, onMap }: OrganizerProps): React.JSX.Element {
  const sold = seats.filter((seat) => seat.status === 'SOLD').length;
  const occupancy = seats.length ? Math.round((sold / seats.length) * 100) : 0;
  const values = demoMode ? demoSalesByMinute : liveSales;
  const highest = Math.max(1, ...values);
  const points = values.map((value, index) => `${(index / Math.max(1, values.length - 1)) * 100},${100 - value / highest * 78}`).join(' ');
  return <section className="organizer-screen">
    <div className="organizer-title"><div><h1>La sala<br /><i>respira.</i></h1><p>{event.name}<span> · </span>{demoMode ? 'Métricas simuladas' : 'Actualización en vivo'}</p></div><button className="text-control" onClick={onMap}>Ver el recinto <ArrowRight size={16} /></button></div>
    <div className="organizer-lead"><span>Entradas vendidas</span><div><strong>{sales.totalSales}</strong><p>{demoMode ? 'cifras de demostración' : 'ventas confirmadas'}</p></div><div className="lead-glow" aria-hidden="true" /></div>
    <div className="organizer-details"><section className="occupancy-section"><h2>Ocupación de la sala</h2><div className="occupancy-number">{demoMode ? 68 : occupancy}<small>%</small></div><div className="occupancy-arc"><span style={{ width: `${demoMode ? 68 : occupancy}%` }} /></div><p>{sold} de {seats.length} asientos vendidos</p></section>
      <section className="sales-section"><div className="sales-heading"><h2>Ritmo de venta</h2><span>{values.length ? values[values.length - 1] : 0} <small>entradas/min</small></span></div>{values.length > 1 ? <svg viewBox="0 0 100 74" preserveAspectRatio="none" role="img" aria-label="Ventas por minuto"><defs><linearGradient id="sales-light" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#f0a17f" stopOpacity=".34" /><stop offset="1" stopColor="#f0a17f" stopOpacity="0" /></linearGradient></defs><polygon points={`0,74 ${points} 100,74`} fill="url(#sales-light)" /><polyline points={points} fill="none" stroke="#f3b08d" strokeWidth="1.3" vectorEffect="non-scaling-stroke" /></svg> : <p>Esperando actividad de ventas.</p>}<div className="sales-axis"><span>Hace 12 min</span><span>Ahora</span></div></section></div>
    <div className="zone-inventory">{zoneOrder.map((tier) => { const group = seats.filter((seat) => seat.tier === tier); const count = group.filter((seat) => seat.status === 'SOLD').length; const percent = group.length ? Math.round(count / group.length * 100) : 0; return <div className={`inventory-line tier-${tier.toLowerCase()}`} key={tier}><span>{tierLabels[tier]}</span><div><i style={{ width: `${percent}%` }} /></div><b>{count}/{group.length}</b></div>; })}</div>
  </section>;
}

interface TicketViewProps { event: PulseEvent; seats: SeatItem[]; total: number; demoMode: boolean; message: string; onMap: () => void; }

function TicketView({ event, seats, total, demoMode, message, onMap }: TicketViewProps): React.JSX.Element {
  return <section className="digital-ticket-screen"><motion.div className="printed-ticket" initial={{ opacity: 0, y: 30, rotateX: 5 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ duration: .55, ease: [.23, 1, .32, 1] }}><div className="print-mark"><Check size={22} /></div><p className="print-kicker">{demoMode ? 'ENTRADA DE DEMOSTRACIÓN' : 'COMPRA CONFIRMADA'}</p><h1>{event.name}</h1><p className="print-venue">{event.venue}</p><div className="print-dash" />{seats.map((seat) => <div className="print-seat" key={seat.id}><span>{tierLabels[seat.tier]} · fila {seat.row} · asiento {seat.number}</span><b>{money(seatPrice(seat, demoMode))}</b></div>)}<div className="print-total"><span>Total</span><strong>{money(total)}</strong></div><p className="print-message">{message}</p><p className="qr-honesty">El código QR rotativo aún no se emite desde este flujo.</p></motion.div><button className="text-control" onClick={onMap}>Volver al mapa <ArrowRight size={16} /></button></section>;
}

interface LoginDialogProps { onClose: () => void; onSubmit: (_email: string, _password: string) => Promise<void>; }

function LoginDialog({ onClose, onSubmit }: LoginDialogProps): React.JSX.Element {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> { event.preventDefault(); setPending(true); setError(''); try { await onSubmit(email, password); } catch (reason) { setError(reason instanceof Error ? reason.message : 'No se pudo iniciar sesión.'); } finally { setPending(false); } }
  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="login-dialog" role="dialog" aria-modal="true" aria-labelledby="login-title"><button className="dialog-close" aria-label="Cerrar diálogo" onClick={onClose}><X size={18} /></button><h2 id="login-title">Volvamos a la sala.</h2><p>Inicia sesión para retener tus localidades.</p><form onSubmit={(event) => void submit(event)}><label htmlFor="login-email">Correo electrónico</label><input id="login-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /><label htmlFor="login-password">Contraseña</label><input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />{error && <div className="form-error" role="alert">{error}</div>}<button className="continue-button" type="submit" disabled={pending}>{pending ? 'Validando…' : 'Iniciar sesión'} <ArrowRight size={16} /></button></form><small>¿Aún no tienes cuenta? El registro se habilita desde la API.</small></section></div>;
}

export function ImmersiveApp(): React.JSX.Element {
  const [screen, setScreen] = useState<Screen>('map');
  const [event, setEvent] = useState<PulseEvent>(demoEvent);
  const [events, setEvents] = useState<PulseEvent[]>([]);
  const [seats, setSeats] = useState<SeatItem[]>(createDemoSeats());
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [demoMode, setDemoMode] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [loginOpen, setLoginOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [sales, setSales] = useState<SalesMetrics>({ eventId: demoEvent.id, totalSales: 42 });
  const [liveSales, setLiveSales] = useState<number[]>([]);
  const [receipt, setReceipt] = useState('');
  const [completedSeats, setCompletedSeats] = useState<SeatItem[]>([]);
  const [completedTotal, setCompletedTotal] = useState(0);
  const [paying, setPaying] = useState(false);
  const [eventPickerOpen, setEventPickerOpen] = useState(false);
  const idempotencyRef = useRef<{ selection: string; key: string } | null>(null);
  const selectedSeats = useMemo(() => seats.filter((seat) => selectedSeatIds.includes(seat.id)), [seats, selectedSeatIds]);

  useEffect(() => {
    let active = true;
    ApiClient.listEvents().then((availableEvents) => {
      if (!active) return;
      setEvents(availableEvents);
      if (availableEvents.length) { setDemoMode(false); setEvent(availableEvents[0]); setSales({ eventId: availableEvents[0].id, totalSales: 0 }); setLiveSales([]); }
    }).catch(() => { if (active) setNotice('No se pudo conectar con la API. La demostración sigue disponible.'); }).finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (demoMode) { setSeats(createDemoSeats()); return undefined; }
    let active = true;
    ApiClient.listSeats(event.id).then((items) => { if (active) setSeats(items); }).catch((error: Error) => { if (active) setNotice(error.message); });
    return () => { active = false; };
  }, [demoMode, event.id]);

  useEffect(() => {
    if (demoMode) return undefined;
    return ApiClient.subscribeToSeatChanges((change: SeatChangedEvent) => {
      if (change.eventId !== event.id) return;
      setSeats((current) => current.map((seat) => seat.id === change.seatId ? { ...seat, status: change.currentStatus } : seat));
      if (change.salesDelta > 0) { setLiveSales((current) => [...current.slice(-10), change.salesDelta]); setSales((current) => ({ ...current, totalSales: current.totalSales + change.salesDelta })); }
      if (!change.userId || change.userId !== ApiClient.currentUserId()) {
        setSelectedSeatIds((current) => current.filter((seatId) => seatId !== change.seatId));
      }
    });
  }, [demoMode, event.id]);

  useEffect(() => {
    if (demoMode) return undefined;
    let active = true;
    ApiClient.metrics(event.id).then((metrics) => { if (active) setSales(metrics); }).catch(() => undefined);
    return () => { active = false; };
  }, [demoMode, event.id]);

  const toggleSeat = useCallback(async (seat: SeatItem) => {
    const isSelected = selectedSeatIds.includes(seat.id);
    if (demoMode) {
      if (!isSelected && seat.status !== 'AVAILABLE') return;
      setSelectedSeatIds((current) => isSelected ? current.filter((id) => id !== seat.id) : [...current, seat.id]);
      return;
    }
    if (!window.localStorage.getItem('pulse.accessToken')) {
      setLoginOpen(true);
      setNotice('Inicia sesión para retener y comprar tus asientos.');
      return;
    }
    try {
      if (isSelected) {
        await ApiClient.releaseSeat(seat.id);
        setSelectedSeatIds((current) => current.filter((id) => id !== seat.id));
        setSeats((current) => current.map((item) => item.id === seat.id ? { ...item, status: 'AVAILABLE' } : item));
      } else {
        if (seat.status !== 'AVAILABLE') return;
        await ApiClient.holdSeat(seat.id);
        setSelectedSeatIds((current) => current.includes(seat.id) ? current : [...current, seat.id]);
        setSeats((current) => current.map((item) => item.id === seat.id ? { ...item, status: 'HELD' } : item));
      }
      setNotice('');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo actualizar la retención.');
      try { setSeats(await ApiClient.listSeats(event.id)); } catch { /* Conserva el mapa visible si falla la recarga. */ }
    }
  }, [demoMode, event.id, selectedSeatIds]);

  function changeEvent(eventId: string): void {
    const nextEvent = events.find((item) => item.id === eventId);
    if (nextEvent) { setEvent(nextEvent); setSelectedSeatIds([]); setReceipt(''); setSales({ eventId: nextEvent.id, totalSales: 0 }); setLiveSales([]); setEventPickerOpen(false); }
  }

  function transitionEvent(eventId: string): void {
    const transitionDocument = document as Document & { startViewTransition?: (_callback: () => void) => void };
    if (transitionDocument.startViewTransition) transitionDocument.startViewTransition(() => changeEvent(eventId));
    else changeEvent(eventId);
  }

  async function completeCheckout(): Promise<void> {
    if (!selectedSeats.length) return;
    if (!demoMode && !window.localStorage.getItem('pulse.accessToken')) { setLoginOpen(true); setNotice('Inicia sesión para retener y comprar tus asientos.'); return; }
    setPaying(true);
    if (demoMode) {
      setCompletedSeats(selectedSeats);
      setCompletedTotal(selectedSeats.reduce((sum, seat) => sum + demoPrices[seat.tier], 0));
      setSeats((current) => current.map((seat) => selectedSeatIds.includes(seat.id) ? { ...seat, status: 'SOLD' } : seat));
      setSales((current) => ({ ...current, totalSales: current.totalSales + selectedSeats.length }));
      setLiveSales((current) => [...current.slice(-10), selectedSeats.length]);
      setReceipt(`Compra simulada: ${selectedSeats.length} ${selectedSeats.length === 1 ? 'entrada' : 'entradas'}.`);
      setSelectedSeatIds([]); setScreen('ticket'); setPaying(false); return;
    }
    const selection = [...selectedSeatIds].sort().join('|');
    if (idempotencyRef.current?.selection !== selection) idempotencyRef.current = { selection, key: crypto.randomUUID() };
    try {
      const order = await ApiClient.checkout(selectedSeatIds, idempotencyRef.current.key);
      setCompletedSeats(selectedSeats); setCompletedTotal(selectedSeats.reduce((sum, seat) => sum + tierPrices[seat.tier], 0));
      setReceipt(`Orden ${order.id.slice(0, 8)} confirmada.`); idempotencyRef.current = null; setSelectedSeatIds([]); setScreen('ticket');
      try { setSeats(await ApiClient.listSeats(event.id)); } catch { /* WebSocket conserva la actualización en vivo. */ }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'No se pudo completar la compra.');
      await Promise.allSettled(selectedSeatIds.map((seatId) => ApiClient.releaseSeat(seatId)));
    } finally { setPaying(false); }
  }

  async function signIn(email: string, password: string): Promise<void> { await ApiClient.login(email, password); setLoginOpen(false); setNotice('Sesión iniciada. Ya puedes retener tus asientos.'); }

  const ticketTotal = completedTotal;

  return <div className={`app-shell screen-${screen}`}>
    <aside className="app-sidebar" aria-label="Navegación principal">
      <a className="sidebar-brand" href="#mapa" onClick={() => setScreen('map')}><span className="brand-pulse" aria-hidden="true"><i /><i /><i /><i /></span><b>PULSE</b></a>
      <p className="sidebar-caption">Tu noche empieza aquí</p>
      <nav className="side-nav">
        <button className={screen === 'map' ? 'nav-item active' : 'nav-item'} onClick={() => setScreen('map')} aria-current={screen === 'map' ? 'page' : undefined}><LayoutGrid size={18} /><span>Mapa de asientos</span></button>
        <button className={screen === 'checkout' || screen === 'ticket' ? 'nav-item active' : 'nav-item'} onClick={() => setScreen('checkout')} aria-current={screen === 'checkout' ? 'page' : undefined}><TicketCheck size={18} /><span>Checkout</span>{selectedSeats.length > 0 && <i>{selectedSeats.length}</i>}</button>
        <button className={screen === 'organizer' ? 'nav-item active' : 'nav-item'} onClick={() => setScreen('organizer')} aria-current={screen === 'organizer' ? 'page' : undefined}><BarChart3 size={18} /><span>Organización</span></button>
      </nav>
      <div className="sidebar-event"><span className="sidebar-label">EVENTO ACTUAL</span><b>{event.name}</b><span>{event.venue}</span>{events.length > 1 && <button className="event-picker-trigger" onClick={() => setEventPickerOpen(true)}>Cambiar evento <ChevronDown size={14} /></button>}</div>
      <button className="sidebar-account" onClick={() => setLoginOpen(true)}><span className="account-monogram">P</span><span><b>Tu cuenta</b><small>{window.localStorage.getItem('pulse.accessToken') ? 'Sesión activa' : 'Iniciar sesión'}</small></span><ChevronDown size={15} /></button>
    </aside>
    <div className={`app-main${screen === 'map' ? ' map-active' : ''}`}>
      <header className="topbar"><div className="breadcrumb"><span>Eventos</span><span aria-hidden="true">/</span><b>{screenLabels[screen]}</b></div><div className="topbar-actions"><span className={demoMode ? 'mode-pill' : 'mode-pill connected'}><i />{demoMode ? 'Modo demostración' : 'API conectada'}</span><button className="account-control" aria-label="Abrir cuenta" onClick={() => setLoginOpen(true)}>P</button></div></header>
      {eventPickerOpen && <div className="event-picker-backdrop" role="presentation" onMouseDown={(eventClick) => eventClick.target === eventClick.currentTarget && setEventPickerOpen(false)}><section className="event-picker" role="dialog" aria-modal="true" aria-labelledby="event-picker-title"><button className="dialog-close" onClick={() => setEventPickerOpen(false)} aria-label="Cerrar"><X size={18} /></button><h2 id="event-picker-title">Cambiar evento</h2><p>Elige el evento que quieres explorar.</p>{events.map((item) => <button className="event-option" key={item.id} onClick={() => transitionEvent(item.id)}><span>{item.name}<small>{item.venue}</small></span><ArrowRight size={17} /></button>)}</section></div>}
      <main className="main-scene" id="mapa">
        <AnimatePresence mode="wait" initial={false}>
          {screen === 'map' && <motion.div key="map" className="screen-transition" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .18 }}><SeatMapView event={event} seats={seats} selectedSeatIds={selectedSeatIds} demoMode={demoMode} isLoading={isLoading} notice={notice} onSelect={toggleSeat} onCheckout={() => setScreen('checkout')} onClearNotice={() => setNotice('')} /></motion.div>}
          {screen === 'checkout' && <motion.div key="checkout" className="screen-transition" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: .2 }}><CheckoutView event={event} seats={selectedSeats} demoMode={demoMode} isPaying={paying} onBack={() => setScreen('map')} onPay={completeCheckout} /></motion.div>}
          {screen === 'organizer' && <motion.div key="organizer" className="screen-transition" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .18 }}><OrganizerView event={event} seats={seats} sales={sales} liveSales={liveSales} demoMode={demoMode} onMap={() => setScreen('map')} /></motion.div>}
          {screen === 'ticket' && <motion.div key="ticket" className="screen-transition" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .2 }}><TicketView event={event} seats={completedSeats} total={ticketTotal} demoMode={demoMode} message={receipt} onMap={() => setScreen('map')} /></motion.div>}
        </AnimatePresence>
      </main>
      <footer className="app-footer"><span>PULSE · Eventos en vivo</span><span>{demoMode ? 'Datos simulados' : 'Inventario conectado'} <i /></span></footer>
    </div>
    {loginOpen && <LoginDialog onClose={() => setLoginOpen(false)} onSubmit={signIn} />}
  </div>;
}

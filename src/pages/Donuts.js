/* Donuts.js */

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { Coffee, Trash2, Undo2 } from 'lucide-react';
import './Donuts.css';
import donutImage from '../assets/images/donuts.jpg';
import coffeeImage from '../assets/images/coffee.jpg';
import coffeePot from '../assets/images/Coffee_Pot.gif';
import handOpen from '../assets/images/hands_open.png';
import handClap from '../assets/images/hands_clap.png';

const CoffeeCup = ({ cup, potRef, reducedMotion, onDelivered }) => {
  const imageRef = useRef(null);

  useLayoutEffect(() => {
    if (cup.delivered) return;
    const image = imageRef.current;
    if (reducedMotion || !image.animate) {
      onDelivered(cup.id);
      return;
    }
    const source = potRef.current.getBoundingClientRect();
    const target = image.getBoundingClientRect();
    const startX = source.left + source.width / 2 - target.left - target.width / 2;
    const startY = source.top + source.height / 2 - target.top - target.height / 2;
    const animation = image.animate([
      { transform: `translate(${startX}px, ${startY}px) scale(0.35) rotate(-16deg)`, opacity: 0.4, offset: 0 },
      { transform: `translate(${startX * 0.45}px, ${startY * 0.45 - 48}px) scale(0.85) rotate(7deg)`, opacity: 1, offset: 0.55 },
      { transform: 'translate(0, -4px) scale(1.04) rotate(-2deg)', opacity: 1, offset: 0.88 },
      { transform: 'translate(0, 0) scale(1) rotate(0)', opacity: 1, offset: 1 }
    ], { duration: 1100, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'both' });
    animation.onfinish = () => onDelivered(cup.id);
    const settle = () => animation.finish();
    const tray = image.closest('.donuts-coffee-cups-container');
    const originalWidth = tray.getBoundingClientRect().width;
    const observer = new ResizeObserver(() => {
      if (Math.abs(tray.getBoundingClientRect().width - originalWidth) > 0.5) settle();
    });
    observer.observe(tray);
    window.addEventListener('resize', settle);
    return () => {
      animation.onfinish = null;
      animation.cancel();
      observer.disconnect();
      window.removeEventListener('resize', settle);
    };
  }, [cup.id, cup.delivered, potRef, reducedMotion, onDelivered]);

  return (
    <li className={`donuts-coffee-slot ${cup.delivered ? 'is-served' : 'is-delivering'}`} data-cup-id={cup.id} aria-label={`Cup ${cup.id}, ${cup.delivered ? 'served' : 'in flight'}`}>
      <img ref={imageRef} src={coffeeImage} alt="" draggable="false" className="donuts-coffee-image" />
    </li>
  );
};

const Donuts = () => {
  const [coffeeCups, setCoffeeCups] = useState([]);
  const [isClapping, setIsClapping] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const nextIdRef = useRef(1);
  const timeoutRef = useRef(null);
  const potRef = useRef(null);
  const clapRef = useRef(null);
  const served = coffeeCups.filter(cup => cup.delivered).length;

  const deliver = useCallback(id => {
    setCoffeeCups(cups => cups.map(cup => cup.id === id ? { ...cup, delivered: true } : cup));
  }, []);

  const clap = () => {
    const id = nextIdRef.current++;
    setCoffeeCups(cups => [...cups, { id, delivered: false }]);
    setIsClapping(true);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setIsClapping(false), 200);
  };

  const clearTray = () => {
    clearTimeout(timeoutRef.current);
    setIsClapping(false);
    setCoffeeCups([]);
  };

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = event => setReducedMotion(event.matches);
    media.addEventListener('change', updateMotion);
    clapRef.current.focus({ preventScroll: true });
    return () => {
      clearTimeout(timeoutRef.current);
      media.removeEventListener('change', updateMotion);
    };
  }, []);

  return (
    <section className="donuts-container" aria-label="Donuts and Coffee">
      <header className="donuts-header">
        <h1>Donuts and Coffee</h1>
        <div className="donuts-actions">
          <div className="donuts-count" role="status" aria-live="polite" aria-atomic="true"><strong>{served}</strong> served<span>{coffeeCups.length - served} in flight</span></div>
          <button type="button" title="Undo last cup" aria-label="Undo last cup" disabled={!coffeeCups.length} onClick={() => setCoffeeCups(cups => cups.slice(0, -1))}><Undo2 /></button>
          <button type="button" title="Clear tray" aria-label="Clear tray" disabled={!coffeeCups.length} onClick={clearTray}><Trash2 /></button>
        </div>
      </header>
      <div className="donuts-content" style={{ cursor: `url(${isClapping ? handClap : handOpen}) 16 16, pointer` }} onClick={event => { if (!event.target.closest('button')) clap(); }}>
        <div className="donuts-countertop">
          <div className="donuts-pot-position" ref={potRef}>
            {reducedMotion ? <Coffee className="donuts-static-pot" role="img" aria-label="Coffee pot" /> : <img src={coffeePot} alt="Coffee pot" draggable="false" className="donuts-coffee-pot" />}
          </div>
          <img src={donutImage} alt="Donuts" draggable="false" className="donuts-donut-image" />
          <button ref={clapRef} type="button" className="donuts-clap" title="Clap for coffee (Enter or Space)" onClick={clap} onKeyDown={event => { if (event.repeat && [' ', 'Enter'].includes(event.key)) event.preventDefault(); }}>
            <img src={isClapping && !reducedMotion ? handClap : handOpen} alt="" draggable="false" />
            <span>Clap for coffee</span>
          </button>
        </div>
        <div className="donuts-tray">
          <h2>Coffee tray</h2>
          <ul className="donuts-coffee-cups-container" aria-label="Coffee cups">
            {coffeeCups.map(cup => <CoffeeCup key={cup.id} cup={cup} potRef={potRef} reducedMotion={reducedMotion} onDelivered={deliver} />)}
            {Array.from({ length: Math.max(0, 6 - coffeeCups.length) }, (_, index) => <li key={`empty-${index}`} className="donuts-coffee-slot donuts-empty-slot" aria-hidden="true" />)}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default Donuts;

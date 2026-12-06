import React, { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import './AboutPage.css';
import pcLogo from '../assets/images/PC+Logo.png';
import reactLogo from '../assets/images/React_Logo.png';
import pythonLogo from '../assets/images/Python_Logo.jfif';
import mongoLogo from '../assets/images/Mongo_Logo.png';
import oracleLogo from '../assets/images/Oracle_Logo.png';

const legs = [
  ['HTTP request', 'Flask receives the request from the React client.'],
  ['Database query', 'The query reaches the database of record: EDF (Oracle) or EDF MS (MongoDB).'],
  ['Query result', 'Flask receives the records and transforms them into catalog metadata.'],
  ['HTTP response', 'React receives the response and renders the catalog data.'],
];

function Pipe({ active, step, arrive }) {
  return <div className="trace-pipe" aria-hidden="true">
    {active && <span key={step} className={'trace-packet' + (step >= 2 ? ' returning' : '')} onAnimationEnd={arrive}>{legs[step][0]}</span>}
  </div>;
}

export default function AboutPage() {
  const [step, setStep] = useState(-1);
  const running = step >= 0 && step < legs.length;
  const start = () => { if (!running) setStep(0); };
  const arrive = () => setStep(current => current === step ? step + 1 : current);
  const status = running ? `${legs[step][0]} in transit` : step < 0 ? 'Ready' : 'Complete';
  const ActionIcon = step === legs.length ? RotateCcw : Play;

  return <section className="api-trace" aria-labelledby="trace-title">
    <header className="trace-heading"><div><small>About / Data Catalog</small><h1 id="trace-title">API round trip</h1></div>
      <button type="button" disabled={running} onClick={start}><ActionIcon size={16} aria-hidden="true" />{step === legs.length ? 'Replay' : 'Run trace'}</button>
    </header>
    <div className="trace-layout">
      <div className="trace-map">
        <button className="trace-station" type="button" aria-label="Run trace from React client" disabled={running} onClick={start} onPointerEnter={event => { if (event.pointerType === 'mouse') start(); }}>
          <span><small>01 / Frontend</small><strong>React client</strong></span><span className="trace-logos"><img src={pcLogo} alt="" /><img src={reactLogo} alt="" /></span>
        </button>
        <Pipe active={step === 0 || step === 3} step={step} arrive={arrive} />
        <div className="trace-station"><span><small>02 / Backend</small><strong>Flask API</strong></span><img src={pythonLogo} alt="Python" /></div>
        <Pipe active={step === 1 || step === 2} step={step} arrive={arrive} />
        <div className="trace-station"><span><small>03 / Storage</small><strong>Oracle / MongoDB</strong></span><span className="trace-logos"><img src={oracleLogo} alt="" /><img src={mongoLogo} alt="" /></span></div>
      </div>
      <section className="trace-log" aria-labelledby="trace-log-title"><small>Request lifecycle</small><h2 id="trace-log-title">Event trace</h2>
        <p className="trace-status" role="status">{step > 0 ? `${legs[step - 1][0]} delivered. ` : ''}{status}</p>
        <ol>{legs.map(([label, message], index) => <li key={label} className={step > index ? 'delivered' : ''}><strong>{label}</strong>{step > index && <p>{message}</p>}</li>)}</ol>
      </section>
    </div>
  </section>;
}
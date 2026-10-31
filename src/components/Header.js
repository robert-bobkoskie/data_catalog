/* src/components/Header.js */

import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Header.css';
import logo from '../assets/images/ATT_Business_2.png';
import donut from '../assets/images/donut_11.png';

function Header() {
  const [showLadder, setShowLadder] = useState(false);
  const dataLinkRef = useRef(null);
  const navigate = useNavigate();

  const handleLogoClick = () => {
    navigate('/landing');
  };

  const handleDonutClick = () => {
    navigate('/donuts'); // Navigate to the Donuts page
  };

  const handleCharacterClick = (character) => {
    if (character === '\u0393') {
      // window.location.href = 'https://www.google.com';
      navigate('/conway');
    } else if (character === '\u03A3') {
      navigate('/snake');
    } else if (character === '\u0394') {
      navigate('/dejarik');
    } else if (character === '\u0398') {
      navigate('/tetris');
    }
  };

  return (
    <header className="header" role="banner">
      <img src={logo} alt="Home" className="logo" onClick={handleLogoClick} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && handleLogoClick()} />
      <nav className="nav-left" aria-label="Main navigation">
        <ul>
          <li><Link to="/dashboards">Dashboards</Link></li>
          <li
            ref={dataLinkRef}
            onMouseEnter={() => setShowLadder(true)}
            onMouseLeave={() => setShowLadder(false)}
          >
            <Link to="#" aria-haspopup="true" aria-expanded={showLadder}>Data</Link>
            {showLadder && (
              <div className="ladder-display" role="menu">
                <Link to="/data" className="dropdown-item" role="menuitem">• EDF (Oracle)</Link>
                <Link to="/edf-ms-oracle" className="dropdown-item" role="menuitem">• EDF MS (Mongo)</Link>
              </div>
            )}
          </li>
          <li><Link to="/sql">SQL</Link></li>
        </ul>
      </nav>
      <nav className="nav-right" aria-label="Games and extras">
        <ul>
		  <li><span className="greek" role="button" tabIndex={0} aria-label="Tetris" onClick={() => handleCharacterClick('\u0398')} onKeyDown={(e) => e.key === 'Enter' && handleCharacterClick('\u0398')}>&#x0398;</span></li>
		  <li><span className="greek" role="button" tabIndex={0} aria-label="Dejarik" onClick={() => handleCharacterClick('\u0394')} onKeyDown={(e) => e.key === 'Enter' && handleCharacterClick('\u0394')}>&#x0394;</span></li>
          <li><span className="greek" role="button" tabIndex={0} aria-label="Snake" onClick={() => handleCharacterClick('\u03A3')} onKeyDown={(e) => e.key === 'Enter' && handleCharacterClick('\u03A3')}>&#x03A3;</span></li>
          <li><span className="greek" role="button" tabIndex={0} aria-label="Conway's Game of Life" onClick={() => handleCharacterClick('\u0393')} onKeyDown={(e) => e.key === 'Enter' && handleCharacterClick('\u0393')}>&#x0393;</span></li>
          <li><img src={donut} alt="Donuts" className="donut" role="button" tabIndex={0} onClick={handleDonutClick} onKeyDown={(e) => e.key === 'Enter' && handleDonutClick()} /></li>
          <li><Link to="/about">About</Link></li>
        </ul>
      </nav>
    </header>
  );
}

export default Header;

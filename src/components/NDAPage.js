import React from 'react';
import './NDAPage.css';
import signature from '../assets/images/signature_05.gif';

const NDAPage = ({ title = 'Under Non-Disclosure' }) => {
  return (
    <div className="nda-page" role="main" aria-label={title}>
      <h1>{title}</h1>
      <img src={signature} alt="Non-disclosure signature" className="nda-image" />
    </div>
  );
};

export default NDAPage;

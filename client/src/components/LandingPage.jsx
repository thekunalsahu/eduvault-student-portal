import { useMemo } from 'react';
import Threads from './Threads.jsx';
import Lanyard from './Lanyard.jsx';
import {
  createCardBackTexture,
  createCardFrontTexture,
  createStrapBandTexture,
} from '../utils/cardTextures.js';
import { Icon } from './Icons.jsx';

export default function LandingPage({ onNavigateAuth }) {
  const cardAssets = useMemo(() => {
    if (typeof document === 'undefined') return { front: '', back: '', strap: '' };
    return {
      front: createCardFrontTexture(),
      back: createCardBackTexture(),
      strap: createStrapBandTexture(),
    };
  }, []);

  return (
    <div className="landing-page">
      {/* React Bits Threads WebGL Background */}
      <div className="landing-threads-bg" aria-hidden="true">
        <Threads
          color="#ffffff"
          lineCount={90}
          thickness={0.6}
          softness={1.3}
          amplitude={1.7}
          distance={0.4}
          waves={1.05}
          speed={0.6}
          split={0.04}
          fray={0.5}
          angle={25}
          taper={0.85}
          brightness={1.4}
          parting={0}
          enableMouseInteraction={true}
          fade={0}
          opacity={1}
        />
      </div>

      {/* Subtle dark readability vignette */}
      <div className="landing-vignette" aria-hidden="true" />

      {/* React Bits Interactive 3D Lanyard hanging on the LEFT side */}
      <div className="landing-lanyard-left" aria-label="Interactive 3D Student ID Card">
        <Lanyard
          frontImage={cardAssets.front}
          backImage={cardAssets.back}
          strapImage={cardAssets.strap}
          cardColor="#0c0c0f"
          strapColor="#0c0c0f"
          orientation="portrait"
          finish="metallic"
          metal="silver"
          cornerRadius={0.32}
          size={0.48}
          anchor="center"
          strapLength={0.34}
          strapWidth={0.68}
          gravity={1}
          damping={0.45}
          elasticity={0.5}
          breeze={0.45}
          interactive={true}
          intro={true}
        />
        <span className="lanyard-hint">Drag, throw or click card to flip</span>
      </div>

      <div className="landing-content">
        {/* Navigation */}
        <header className="landing-nav">
          <div className="landing-brand">
            <span className="landing-brand-mark">
              <Icon name="cap" size={19} />
            </span>
            <span className="landing-brand-text">EduVault</span>
          </div>

          <nav className="landing-nav-actions" aria-label="Landing actions">
            <button
              type="button"
              className="lp-btn lp-btn-ghost"
              onClick={() => onNavigateAuth({ role: 'teacher', mode: 'login' })}
            >
              Teacher
            </button>
            <button
              type="button"
              className="lp-btn lp-btn-outline"
              onClick={() => onNavigateAuth({ role: 'student', mode: 'login' })}
            >
              Log In
            </button>
            <button
              type="button"
              className="lp-btn lp-btn-solid"
              onClick={() => onNavigateAuth({ role: 'student', mode: 'register' })}
            >
              Sign Up
            </button>
          </nav>
        </header>

        {/* Hero Section (balanced right of the hanging 3D Lanyard on desktop) */}
        <main className="landing-hero with-lanyard">
          <div className="landing-eyebrow">
            <span className="eyebrow-dot" />
            <span>Student Details Portal &bull; React + Node.js + SQLite</span>
          </div>

          <h1 className="landing-title">
            Your student profile,
            <br />
            <span className="landing-title-muted">saved &amp; secured.</span>
          </h1>

          <p className="landing-subtitle">
            Register once with your complete personal, address, guardian, and academic details. Log
            in to verify your identity, view your saved record, and edit only your own profile
            anytime.
          </p>

          <div className="landing-cta-row">
            <button
              type="button"
              className="lp-btn lp-btn-solid lp-btn-lg"
              onClick={() => onNavigateAuth({ role: 'student', mode: 'register' })}
            >
              <span>Create Student Account</span>
              <Icon name="arrow-right" size={18} />
            </button>
            <button
              type="button"
              className="lp-btn lp-btn-outline lp-btn-lg"
              onClick={() => onNavigateAuth({ role: 'student', mode: 'login' })}
            >
              <Icon name="lock" size={16} />
              <span>Log In to View Details</span>
            </button>
          </div>

          <div className="landing-role-link">
            Are you faculty?{' '}
            <button
              type="button"
              onClick={() => onNavigateAuth({ role: 'teacher', mode: 'login' })}
            >
              Open Teacher Portal →
            </button>
          </div>

          {/* 3-Card Monochrome Feature Strip */}
          <section className="landing-features" aria-label="Portal highlights">
            <article className="lp-feature-card">
              <div className="lp-feature-icon">
                <Icon name="user-plus" size={20} />
              </div>
              <h3>3-Step Student Form</h3>
              <p>
                Capture name, phone, address, guardian info, course, marks, and skills with live
                validation and auto roll numbers.
              </p>
            </article>

            <article className="lp-feature-card">
              <div className="lp-feature-icon">
                <Icon name="shield" size={20} />
              </div>
              <h3>Verified Private Access</h3>
              <p>
                Every account is protected with salted password hashing and session verification
                before details are revealed.
              </p>
            </article>

            <article className="lp-feature-card">
              <div className="lp-feature-icon">
                <Icon name="edit" size={20} />
              </div>
              <h3>Edit Your Own Details</h3>
              <p>
                View, print, copy, export JSON, and update strictly your own record through the
                authenticated REST API.
              </p>
            </article>
          </section>

          {/* Compact 3-Step Flow */}
          <div className="landing-steps">
            <div className="lp-step">
              <span className="lp-step-num">01</span>
              <span>Fill form &amp; create account</span>
            </div>
            <span className="lp-step-sep" aria-hidden="true" />
            <div className="lp-step">
              <span className="lp-step-num">02</span>
              <span>Log in &amp; verify yourself</span>
            </div>
            <span className="lp-step-sep" aria-hidden="true" />
            <div className="lp-step">
              <span className="lp-step-num">03</span>
              <span>View, use &amp; edit details</span>
            </div>
          </div>
        </main>

        <footer className="landing-footer">
          <span>EduVault</span>
          <span className="landing-footer-meta">
            Monochrome Edition &bull; Built with React, Three.js &amp; Node.js REST API
          </span>
        </footer>
      </div>
    </div>
  );
}

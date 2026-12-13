'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

const experiments = [
  {
    href: '/dashboards/markets',
    tool: 'Claude Code',
    icon: '📈',
    title: 'Markets Overview',
    description: 'A dashboard of daily candlestick charts for global equity indices, commodities, and FX, built with Next.js and served as a static site on GitHub Pages. Price data is fetched from the Tiingo API via a scheduled GitHub Actions workflow and stored as CSV files — the browser never calls Tiingo directly.',
  },
  {
    href: '/experiments/particle-field',
    tool: 'Claude Code',
    icon: '✨',
    title: 'Particle Field',
    description: '12,000 particles drifting in cool aquatic tones, pulled toward your cursor and glowing red the closer they get — like a magnet through iron filings. Built with plain canvas 2D — no rendering libraries.',
  },
  {
    href: '/experiments/market-sessions',
    tool: 'Claude Code',
    icon: '🕐',
    title: 'Global Market Sessions',
    description: 'A live clock for the US 23/5 trading week, in Melbourne time: pre-market, regular, post-market, overnight and the daily pause, alongside ASX, Tokyo, Hong Kong, Singapore, Europe and the FX sessions. Includes a 7-day view, session overlaps and a modelled activity profile. DST is handled from time zone data, not hard-coded offsets.',
  },
  {
    href: '/experiments/maslow-infrastructure',
    tool: 'Gemini',
    toolVerb: 'Written with',
    icon: '📄',
    cta: 'Read',
    title: 'Sequencing Infrastructure Development: A Maslow-Grounded Strategy for Poverty Eradication',
    description: 'A writing experiment with Google Gemini. I gave it my thesis that water, healthcare, electricity and education should be built in that order, along Maslow\'s hierarchy of needs, and asked it to write an academic article grounded in published sources. Published as Gemini wrote it, references included.',
  },
  {
    href: '/soundstate/',
    staticApp: true,
    tool: 'Google Antigravity',
    icon: '🎧',
    title: 'SoundState',
    description: 'A 100% client-side procedural focus and relaxation audio app built with React, TypeScript, and the native Web Audio API. Synthesizes real-time pink/brown noise via an AudioWorklet, 16 Hz Beta AM, 40 Hz Gamma, 70 BPM sub-pulse, a 0.1 Hz breathing resonance orb, Alpha-to-Theta glide, and procedural rain — with a drift-free timer and zero external audio files.',
  },
];

export default function HomePage() {
  const revealRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.12 }
    );

    revealRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const addRef = (el: HTMLElement | null, i: number) => {
    revealRefs.current[i] = el;
  };

  return (
    <>
      {/* Hero */}
      <section style={{
        background: 'var(--ink)',
        position: 'relative',
        overflow: 'hidden',
        padding: '7rem 1.5rem 6rem',
      }}>
        <div style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '54px 54px',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute',
          top: '-120px',
          right: '-80px',
          width: 600,
          height: 600,
          background: 'radial-gradient(circle, rgba(245,166,35,0.18) 0%, transparent 65%)',
          pointerEvents: 'none',
        }} />

        <div style={{ maxWidth: 'var(--maxw)', margin: '0 auto', position: 'relative' }}>
          <div style={{ marginBottom: '1.75rem' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.375rem 0.875rem',
              borderRadius: 999,
              border: '1px solid rgba(245,166,35,0.4)',
              background: 'var(--accent-soft)',
              fontSize: '0.8125rem',
              fontWeight: 500,
              color: 'var(--accent)',
              letterSpacing: '0.01em',
            }}>
              <span className="pulse-dot" style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--accent)', flexShrink: 0 }} />
              Designed &amp; built with AI
            </span>
          </div>

          <h1 style={{
            fontSize: 'clamp(2.25rem, 5vw, 3.5rem)',
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: '-0.03em',
            color: 'var(--paper)',
            marginBottom: '1.25rem',
            maxWidth: 680,
          }}>
            Personal experiments{' '}
            <span style={{ color: 'var(--accent)' }}>with AI.</span>
          </h1>

          <p style={{
            fontSize: '0.9375rem',
            color: 'var(--grey-500)',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            fontWeight: 500,
            marginBottom: '1.5rem',
          }}>
            JavaScript · Next.js · TypeScript · AI-assisted development
          </p>

          <p style={{
            fontSize: '1.0625rem',
            color: 'var(--grey-300)',
            lineHeight: 1.7,
            maxWidth: 560,
            marginBottom: '2.5rem',
          }}>
            A collection of real-world dashboards, tools and writing experiments with AI. Built with AI tools, shipping ideas faster than I ever could alone.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <a
              href="https://github.com/jaspalsinghau/experiments-with-ai"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary"
            >
              View on GitHub ↗
            </a>
          </div>
        </div>
      </section>

      {/* Experiments */}
      <section style={{ background: 'var(--grey-50)', padding: '5rem 1.5rem' }}>
        <div style={{ maxWidth: 'var(--maxw)', margin: '0 auto' }}>
          <p
            ref={(el) => addRef(el, 0)}
            className="reveal"
            style={{
              fontSize: '0.8125rem',
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--accent)',
              marginBottom: '0.625rem',
            }}
          >
            What I&apos;m building
          </p>
          <h2
            ref={(el) => addRef(el, 1)}
            className="reveal"
            style={{
              fontSize: 'clamp(1.75rem, 3vw, 2.5rem)',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: 'var(--ink)',
              marginBottom: '0.75rem',
            }}
          >
            Experiments
          </h2>
          <p
            ref={(el) => addRef(el, 2)}
            className="reveal"
            style={{
              fontSize: '1.0625rem',
              color: 'var(--grey-500)',
              lineHeight: 1.7,
              maxWidth: 520,
              marginBottom: '3rem',
            }}
          >
            Each project is a standalone experiment: real tools I use and tests of what different AI models can do, built end-to-end with AI.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {experiments.map((exp, i) => {
              const cardStyle: React.CSSProperties = {
                display: 'flex',
                flexDirection: 'column',
                gap: '0.875rem',
                padding: '1.875rem',
                borderRadius: 'var(--radius)',
                border: '1px solid var(--grey-100)',
                background: 'var(--paper)',
                boxShadow: 'var(--shadow)',
                textDecoration: 'none',
                transition: 'transform 0.2s var(--ease), box-shadow 0.2s var(--ease), border-color 0.2s',
              };
              const handleMouseEnter = (e: React.MouseEvent<HTMLAnchorElement>) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
                e.currentTarget.style.borderColor = 'var(--grey-200)';
              };
              const handleMouseLeave = (e: React.MouseEvent<HTMLAnchorElement>) => {
                e.currentTarget.style.transform = '';
                e.currentTarget.style.boxShadow = 'var(--shadow)';
                e.currentTarget.style.borderColor = 'var(--grey-100)';
              };
              const cardInner = (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                    <div style={{ fontSize: '1.75rem' }}>{exp.icon}</div>
                    <span style={{
                      padding: '0.25rem 0.75rem',
                      borderRadius: 999,
                      background: 'var(--accent-soft)',
                      border: '1px solid rgba(245,166,35,0.4)',
                      color: 'var(--accent-deep)',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      whiteSpace: 'nowrap',
                    }}>
                      {exp.toolVerb ?? 'Built with'} {exp.tool}
                    </span>
                  </div>
                  <h3 style={{
                    fontWeight: 700,
                    fontSize: '1.0625rem',
                    color: 'var(--ink)',
                    letterSpacing: '-0.02em',
                  }}>
                    {exp.title}
                  </h3>
                  <p style={{
                    fontSize: '0.9rem',
                    color: 'var(--grey-500)',
                    lineHeight: 1.65,
                    flex: 1,
                  }}>
                    {exp.description}
                  </p>
                  <span style={{
                    alignSelf: 'flex-start',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: 'var(--accent-deep)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                  }}>
                    {exp.cta ?? 'Explore'} →
                  </span>
                </>
              );

              return exp.staticApp ? (
                <a
                  key={exp.href}
                  href={exp.href}
                  ref={(el) => addRef(el, 3 + i)}
                  className="reveal"
                  style={cardStyle}
                  onMouseEnter={handleMouseEnter}
                  onMouseLeave={handleMouseLeave}
                >
                  {cardInner}
                </a>
              ) : (
                <Link
                  key={exp.href}
                  href={exp.href}
                  ref={(el) => addRef(el, 3 + i)}
                  className="reveal"
                  style={cardStyle}
                  onMouseEnter={handleMouseEnter}
                  onMouseLeave={handleMouseLeave}
                >
                  {cardInner}
                </Link>
              );
            })}

            <div
              ref={(el) => addRef(el, 3 + experiments.length)}
              className="reveal"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.875rem',
                padding: '1.875rem',
                borderRadius: 'var(--radius)',
                border: '2px dashed var(--grey-200)',
                background: 'transparent',
              }}
            >
              <div style={{ fontSize: '1.75rem', opacity: 0.4 }}>＋</div>
              <h3 style={{ fontWeight: 600, fontSize: '1.0625rem', color: 'var(--grey-500)' }}>More coming soon</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--grey-300)', lineHeight: 1.65 }}>
                New experiments will appear here as they are built.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Built with AI callout */}
      <section style={{ background: 'var(--ink-soft)', padding: '5rem 1.5rem' }}>
        <div style={{ maxWidth: 'var(--maxw)', margin: '0 auto', textAlign: 'center' }}>
          <p
            ref={(el) => addRef(el, 10)}
            className="reveal"
            style={{
              fontSize: '0.8125rem',
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--accent)',
              marginBottom: '1rem',
            }}
          >
            The tools I use
          </p>
          <h2
            ref={(el) => addRef(el, 11)}
            className="reveal"
            style={{
              fontSize: 'clamp(1.75rem, 3vw, 2.375rem)',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: 'var(--paper)',
              marginBottom: '1.25rem',
              maxWidth: 600,
              margin: '0 auto 1.25rem',
            }}
          >
            Everything in this repo is built with AI
          </h2>
          <p
            ref={(el) => addRef(el, 12)}
            className="reveal"
            style={{
              fontSize: '1.0625rem',
              color: 'var(--grey-300)',
              lineHeight: 1.7,
              maxWidth: 540,
              margin: '0 auto 2.5rem',
            }}
          >
            From architecture decisions to implementation details, AI handles the heavy lifting, letting me focus on what I want to build rather than how to build it.
          </p>
          <a
            ref={(el) => addRef(el, 13)}
            className="reveal btn btn--ghost"
            href="https://github.com/jaspalsinghau/experiments-with-ai"
            target="_blank"
            rel="noopener noreferrer"
          >
            View source on GitHub ↗
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        background: 'var(--ink)',
        padding: '3rem 1.5rem 2.25rem',
        borderTop: '1px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{ maxWidth: 'var(--maxw)', margin: '0 auto' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '2rem', marginBottom: '2.5rem' }}>
            <div>
              <p style={{
                fontSize: '1.125rem',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: 'var(--paper)',
                marginBottom: '0.375rem',
              }}>
                Experiments<span style={{ color: 'var(--accent)' }}>.</span>
              </p>
              <p style={{ fontSize: '0.875rem', color: 'var(--grey-500)' }}>
                Personal experiments with AI.
              </p>
            </div>

            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              <a href="https://github.com/jaspalsinghau/experiments-with-ai" target="_blank" rel="noopener noreferrer"
                style={{ fontSize: '0.875rem', color: 'var(--grey-500)', textDecoration: 'none', transition: 'color 0.2s' }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--paper)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--grey-500)')}
              >
                GitHub ↗
              </a>
            </nav>
          </div>

          <div style={{
            paddingTop: '1.5rem',
            borderTop: '1px solid rgba(255,255,255,0.07)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '0.5rem',
          }}>
            <p style={{ fontSize: '0.8125rem', color: 'var(--grey-600)' }}>
              © {new Date().getFullYear()} Jaspal Singh. All rights reserved.
            </p>
            <p style={{ fontSize: '0.8125rem', color: 'var(--grey-600)' }}>
              Built with AI
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}

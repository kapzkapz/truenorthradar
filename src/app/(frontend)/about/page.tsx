import React from 'react'

export const metadata = {
  title: 'Kapil Mehta — Founder & Technology Leader | TrueNorthRadar',
  description:
    'Technology professional with 20+ years of experience connecting business strategy, technology and innovation.',
}

const EXPERTISE_CARDS = [
  {
    icon: '🌐',
    title: 'Web & Application Development',
    desc: 'WordPress, CMS platforms, web technologies, application functionality, plugins and integrations.',
  },
  {
    icon: '☁️',
    title: 'Cloud & Infrastructure',
    desc: 'Microsoft Azure, Linux environments, cloud hosting, deployment and infrastructure.',
  },
  {
    icon: '⚙️',
    title: 'Software & Platforms',
    desc: 'Platform architecture, integrations, software lifecycle, testing and release management.',
  },
  {
    icon: '📊',
    title: 'Data & Analytics',
    desc: 'GA4, Google Search Console, performance analytics and evidence-based insights.',
  },
  {
    icon: '🔍',
    title: 'Search & Information Management',
    desc: 'Enterprise search, indexing, metadata, information architecture and discovery.',
  },
  {
    icon: '🔐',
    title: 'Cybersecurity & Digital Trust',
    desc: 'Application security, vulnerability management, access controls and risk mitigation.',
  },
  {
    icon: '♿',
    title: 'Accessibility & User Experience',
    desc: 'WCAG, inclusive design, usability and responsive digital experiences.',
  },
  {
    icon: '🤖',
    title: 'Artificial Intelligence & Automation',
    desc: 'Generative AI, LLMs, AI-assisted development, intelligent applications and automation.',
  },
]

const WHAT_I_DO_CARDS = [
  {
    icon: '🧭',
    title: 'IT Project & Technology Leadership',
    desc: 'Lead complex technology initiatives, coordinate multidisciplinary teams, manage delivery risks, oversee vendors and guide implementation.',
  },
  {
    icon: '📐',
    title: 'Digital Product Leadership',
    desc: 'Shape product direction, translate user and business needs into requirements, prioritize improvements and guide digital product lifecycles.',
  },
  {
    icon: '🚀',
    title: 'Digital Transformation',
    desc: 'Modernize digital platforms, improve technology services, explore new capabilities and connect business strategy with technology execution.',
  },
  {
    icon: '💡',
    title: 'Application Development & Innovation',
    desc: 'Conceptualize, experiment with and build digital applications, websites and tools that address practical challenges and improve access to information.',
  },
]

export default function AboutFounderPage() {
  return (
    <div
      style={{
        backgroundColor: '#090d16',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        minHeight: '100vh',
        width: '100%',
        overflowX: 'hidden',
      }}
    >
      {/* STICKY TOP NAVIGATION */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          backgroundColor: '#0f172a',
          borderBottom: '1px solid #1e293b',
          padding: '12px 20px',
        }}
      >
        <div
          style={{
            maxWidth: '1120px',
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <a
            href="/"
            style={{
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '9px',
            }}
          >
            <svg width="30" height="30" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="16" r="14.5" fill="#090d16" stroke="#38bdf8" strokeWidth="2" />
              <circle cx="16" cy="16" r="9.5" stroke="#1e293b" strokeWidth="1.2" />
              <path d="M16 16L25.5 6.5" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="22.5" cy="10.5" r="2.2" fill="#ef4444" />
              <circle cx="16" cy="16" r="2.5" fill="#38bdf8" />
            </svg>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0px',
                fontSize: '21px',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: '#f8fafc',
                lineHeight: 1,
              }}
            >
              <span>TrueNorth</span>
              <span style={{ fontSize: '23px', lineHeight: 1, margin: '0 1px' }} role="img" aria-label="Maple Leaf">
                &#x1F341;
              </span>
              <span style={{ color: '#38bdf8' }}>Radar</span>
            </span>
          </a>

          <a
            href="/"
            style={{
              padding: '7px 14px',
              borderRadius: '6px',
              backgroundColor: '#0284c7',
              color: '#ffffff',
              textDecoration: 'none',
              fontSize: '13px',
              fontWeight: 700,
            }}
          >
            ← Back to Live Radar
          </a>
        </div>
      </header>

      {/* MAIN CONTENT CONTAINER */}
      <main
        style={{
          maxWidth: '1120px',
          margin: '0 auto',
          padding: '36px 20px 64px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '28px',
        }}
      >
        {/* HERO / IDENTITY CARD */}
        <section
          style={{
            backgroundColor: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: '14px',
            padding: '28px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '24px',
          }}
        >
          <div
            style={{
              width: '76px',
              height: '76px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #0284c7 0%, #0f172a 100%)',
              border: '2px solid #38bdf8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '28px',
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '0.03em',
              flexShrink: 0,
            }}
          >
            KM
          </div>

          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <div
              style={{
                fontSize: '12px',
                fontWeight: 800,
                color: '#38bdf8',
                letterSpacing: '0.08em',
                marginBottom: '6px',
              }}
            >
              KM | KAPIL MEHTA • FOUNDER &amp; TECHNOLOGY LEADER
            </div>
            <h1
              style={{
                fontSize: 'clamp(28px, 4vw, 38px)',
                fontWeight: 800,
                margin: '0 0 8px 0',
                color: '#f8fafc',
                lineHeight: 1.15,
              }}
            >
              Kapil Mehta
            </h1>
            <p
              style={{
                fontSize: '14.5px',
                fontWeight: 600,
                color: '#38bdf8',
                margin: '0 0 12px 0',
                lineHeight: 1.5,
              }}
            >
              Technology Leadership &middot; Digital Innovation &middot; IT Project &amp; Product Leadership &middot; Application Development
            </p>
            <p
              style={{
                fontSize: '15.5px',
                color: '#cbd5e1',
                margin: 0,
                lineHeight: 1.7,
              }}
            >
              Technology professional with 20+ years of experience connecting business strategy, technology and innovation. Focused on leading digital transformation, shaping technology solutions and building applications that solve real-world problems.
            </p>
          </div>
        </section>

        {/* 1. PROFESSIONAL PROFILE */}
        <section
          style={{
            backgroundColor: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: '14px',
            padding: '28px',
          }}
        >
          <h2
            style={{
              fontSize: '22px',
              fontWeight: 800,
              margin: '0 0 14px 0',
              color: '#f8fafc',
            }}
          >
            Professional Profile
          </h2>
          <p
            style={{
              fontSize: '15.5px',
              color: '#cbd5e1',
              margin: '0 0 14px 0',
              lineHeight: 1.75,
            }}
          >
            I am a technology and digital innovation professional with more than 20 years of experience across commercial and public-sector environments. My work combines IT project and product leadership, technology modernization, application development and digital transformation.
          </p>
          <p
            style={{
              fontSize: '15.5px',
              color: '#cbd5e1',
              margin: 0,
              lineHeight: 1.75,
            }}
          >
            I enjoy exploring technology, solving complex challenges and turning ideas into practical digital solutions. My focus is on connecting business needs with technology, leading initiatives from concept to implementation and creating solutions that deliver meaningful value.
          </p>
        </section>

        {/* 2. TECHNOLOGY KNOWLEDGE & EXPERTISE (8 INDIVIDUAL CARDS WITH ICONS) */}
        <section>
          <div style={{ marginBottom: '16px' }}>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 800,
                color: '#38bdf8',
                letterSpacing: '0.08em',
              }}
            >
              CORE CAPABILITIES
            </span>
            <h2
              style={{
                fontSize: '24px',
                fontWeight: 800,
                margin: '4px 0 0 0',
                color: '#f8fafc',
              }}
            >
              Technology Knowledge &amp; Expertise
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '16px',
            }}
          >
            {EXPERTISE_CARDS.map((card) => (
              <div
                key={card.title}
                style={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #1e293b',
                  borderRadius: '12px',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ fontSize: '26px', lineHeight: 1 }}>{card.icon}</div>
                <h3
                  style={{
                    fontSize: '16.5px',
                    fontWeight: 700,
                    margin: 0,
                    color: '#f8fafc',
                  }}
                >
                  {card.title}
                </h3>
                <p
                  style={{
                    fontSize: '14px',
                    color: '#cbd5e1',
                    margin: 0,
                    lineHeight: 1.6,
                  }}
                >
                  {card.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. WHAT I DO (4 LARGER CAPABILITY CARDS) */}
        <section>
          <div style={{ marginBottom: '16px' }}>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 800,
                color: '#38bdf8',
                letterSpacing: '0.08em',
              }}
            >
              LEADERSHIP &amp; DELIVERY
            </span>
            <h2
              style={{
                fontSize: '24px',
                fontWeight: 800,
                margin: '4px 0 0 0',
                color: '#f8fafc',
              }}
            >
              What I Do
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: '18px',
            }}
          >
            {WHAT_I_DO_CARDS.map((item) => (
              <div
                key={item.title}
                style={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #1e293b',
                  borderLeft: '4px solid #38bdf8',
                  borderRadius: '12px',
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '24px', lineHeight: 1 }}>{item.icon}</span>
                  <h3
                    style={{
                      fontSize: '18px',
                      fontWeight: 800,
                      margin: 0,
                      color: '#f8fafc',
                    }}
                  >
                    {item.title}
                  </h3>
                </div>
                <p
                  style={{
                    fontSize: '14.5px',
                    color: '#cbd5e1',
                    margin: 0,
                    lineHeight: 1.65,
                  }}
                >
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. ARTIFICIAL INTELLIGENCE & EMERGING TECHNOLOGY */}
        <section
          style={{
            backgroundColor: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: '14px',
            padding: '28px',
          }}
        >
          <span
            style={{
              fontSize: '12px',
              fontWeight: 800,
              color: '#38bdf8',
              letterSpacing: '0.08em',
            }}
          >
            ARTIFICIAL INTELLIGENCE &amp; EMERGING TECHNOLOGY
          </span>
          <h2
            style={{
              fontSize: '22px',
              fontWeight: 800,
              margin: '6px 0 12px 0',
              color: '#f8fafc',
            }}
          >
            Exploring the next generation of technology
          </h2>
          <p
            style={{
              fontSize: '15.5px',
              color: '#cbd5e1',
              margin: '0 0 14px 0',
              lineHeight: 1.75,
            }}
          >
            I am particularly interested in how AI and emerging technologies are changing software development, digital services and problem-solving.
          </p>
          <p
            style={{
              fontSize: '15px',
              fontWeight: 700,
              color: '#f8fafc',
              margin: '0 0 10px 0',
            }}
          >
            My areas of interest include:
          </p>
          <ul
            style={{
              margin: '0 0 16px 0',
              paddingLeft: '20px',
              color: '#cbd5e1',
              fontSize: '15px',
              lineHeight: 1.85,
            }}
          >
            <li>Generative AI and large language models (LLMs).</li>
            <li>AI-assisted software and application development.</li>
            <li>Intelligent agents and workflow automation.</li>
            <li>Retrieval-augmented generation (RAG) and semantic search.</li>
            <li>Natural language processing and knowledge discovery.</li>
            <li>AI-powered applications and digital experiences.</li>
          </ul>
          <p
            style={{
              fontSize: '15.5px',
              color: '#cbd5e1',
              margin: 0,
              lineHeight: 1.75,
            }}
          >
            My interest goes beyond understanding these technologies. I enjoy exploring how they can be applied to build useful solutions and create meaningful impact.
          </p>
        </section>

        {/* 5 & 6. BUILDING & INDEPENDENT PROJECTS + MY PHILOSOPHY (RESPONSIVE 2-COLUMN GRID) */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '20px',
          }}
        >
          {/* 5. BUILDING & INDEPENDENT PROJECTS */}
          <div
            style={{
              backgroundColor: '#0f172a',
              border: '1px solid #1e293b',
              borderRadius: '14px',
              padding: '26px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <span
              style={{
                fontSize: '12px',
                fontWeight: 800,
                color: '#38bdf8',
                letterSpacing: '0.08em',
              }}
            >
              BUILDING &amp; INDEPENDENT PROJECTS &bull; INDEPENDENT EXPLORATION
            </span>
            <h2
              style={{
                fontSize: '21px',
                fontWeight: 800,
                margin: 0,
                color: '#f8fafc',
              }}
            >
              Ideas into applications. Technology into solutions.
            </h2>
            <p
              style={{
                fontSize: '15px',
                color: '#cbd5e1',
                margin: 0,
                lineHeight: 1.7,
              }}
            >
              Beyond my professional work, I enjoy independently developing digital concepts, experimenting with emerging technologies and building applications and tools.
            </p>
            <p
              style={{
                fontSize: '14.5px',
                fontWeight: 700,
                color: '#f8fafc',
                margin: '4px 0 0 0',
              }}
            >
              I am particularly interested in projects that:
            </p>
            <ul
              style={{
                margin: 0,
                paddingLeft: '20px',
                color: '#cbd5e1',
                fontSize: '14.5px',
                lineHeight: 1.8,
              }}
            >
              <li>Improve access to information and knowledge.</li>
              <li>Address real-world challenges.</li>
              <li>Make digital services more accessible.</li>
              <li>Use technology and AI to simplify complex tasks.</li>
              <li>Support communities and the public interest.</li>
            </ul>
          </div>

          {/* 6. MY PHILOSOPHY */}
          <div
            style={{
              backgroundColor: '#0f172a',
              border: '1px solid #1e293b',
              borderRadius: '14px',
              padding: '26px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 800,
                  color: '#38bdf8',
                  letterSpacing: '0.08em',
                }}
              >
                MY PHILOSOPHY
              </span>
              <h2
                style={{
                  fontSize: '21px',
                  fontWeight: 800,
                  margin: 0,
                  color: '#f8fafc',
                }}
              >
                Technology should make a difference.
              </h2>
              <p
                style={{
                  fontSize: '15px',
                  color: '#cbd5e1',
                  margin: 0,
                  lineHeight: 1.75,
                }}
              >
                I believe meaningful innovation starts with understanding a problem, recognizing an opportunity and bringing the right people and technology together.
              </p>
              <p
                style={{
                  fontSize: '15px',
                  color: '#cbd5e1',
                  margin: 0,
                  lineHeight: 1.75,
                }}
              >
                For me, technology leadership is about curiosity, vision, collaboration and execution. The ultimate goal is not simply to build something new, but to create something useful, accessible and valuable.
              </p>
            </div>
          </div>
        </section>

        {/* THE INITIATIVE CARD AT THE BOTTOM */}
        <section
          style={{
            backgroundColor: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: '14px',
            padding: '28px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 800,
                color: '#38bdf8',
                letterSpacing: '0.08em',
              }}
            >
              THE INITIATIVE
            </span>
            <h2
              style={{
                fontSize: '23px',
                fontWeight: 800,
                margin: '6px 0 12px 0',
                color: '#f8fafc',
              }}
            >
              <svg width="24" height="15" viewBox="0 0 24 15" style={{ borderRadius: '2px', border: '1px solid #475569', display: 'inline-block', verticalAlign: 'middle', marginRight: '8px' }} aria-label="Canada Flag"><rect width="24" height="15" fill="#ffffff" /><rect width="6" height="15" fill="#d80621" /><rect x="18" width="6" height="15" fill="#d80621" /><path d="M12 2.4L13.1 5.2L15.6 4.7L14.5 7.2L16.3 8.5L13.6 9.3L13.9 11.1H12.4V13.2H11.6V11.1H10.1L10.4 9.3L7.7 8.5L9.5 7.2L8.4 4.7L10.9 5.2Z" fill="#d80621" /></svg> About This Website — Why I Built TrueNorthRadar
            </h2>
            <p
              style={{
                fontSize: '15.5px',
                color: '#cbd5e1',
                margin: 0,
                lineHeight: 1.75,
              }}
            >
              <strong style={{ color: '#f8fafc' }}>TrueNorthRadar</strong> was created to bridge the gap between technical cyber and network alerts and clear, practical situational awareness for everyday Canadian families, small businesses, and communities. When internet providers experience routing drops, municipal systems face cyber disruptions, or severe events impact regional utilities and supply chains, this platform brings open-source telemetry together in one accessible place.
            </p>
          </div>

          <div
            style={{
              backgroundColor: '#090d16',
              border: '1px solid #1e293b',
              borderLeft: '4px solid #38bdf8',
              borderRadius: '10px',
              padding: '18px 20px',
            }}
          >
            <h3
              style={{
                fontSize: '16px',
                fontWeight: 800,
                margin: '0 0 8px 0',
                color: '#f8fafc',
              }}
            >
              ℹ️ Independence &amp; Disclaimer
            </h3>
            <p
              style={{
                fontSize: '14px',
                color: '#cbd5e1',
                margin: 0,
                lineHeight: 1.65,
              }}
            >
              TrueNorthRadar is an independent, community-built open-data initiative created by Kapil Mehta. It is not affiliated with, endorsed by, or an official portal of any federal, provincial, or municipal government agency. All telemetry is aggregated from publicly available open-intelligence sources for informational and situational awareness purposes only.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              paddingTop: '4px',
            }}
          >
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '10px 18px',
                borderRadius: '8px',
                backgroundColor: '#1e293b',
                border: '1px solid #334155',
                color: '#e2e8f0',
                textDecoration: 'none',
                fontSize: '14px',
                fontWeight: 700,
              }}
            >
              GitHub Repository ↗
            </a>
            <a
              href="/"
              style={{
                padding: '10px 18px',
                borderRadius: '8px',
                backgroundColor: '#0284c7',
                color: '#ffffff',
                textDecoration: 'none',
                fontSize: '14px',
                fontWeight: 700,
              }}
            >
              Return to Live Canadian &amp; Global Radar →
            </a>
          </div>
        </section>
      </main>

      <footer
        style={{
          borderTop: '1px solid #1e293b',
          backgroundColor: '#0f172a',
          padding: '20px',
          textAlign: 'center',
          fontSize: '13px',
          color: '#94a3b8',
        }}
      >
        &copy; 2026 TrueNorthRadar &bull; Created by Kapil Mehta
      </footer>
    </div>
  )
}
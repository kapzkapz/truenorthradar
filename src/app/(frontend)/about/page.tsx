import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Kapil Mehta — Technology Leadership & Digital Innovation | TrueNorthRadar',
  description:
    'Kapil Mehta is a technology and digital innovation leader with more than 20 years of experience spanning IT project delivery, digital product leadership, application development, and digital transformation across commercial and public-sector environments.',
}

export default function AboutFounderPage() {
  const expertiseAreas = [
    {
      icon: '🌐',
      title: 'Web & Application Technologies',
      desc: 'Web platforms, WordPress, content management systems, application functionality, plugins, integrations, web technologies and digital service development.',
    },
    {
      icon: '☁️',
      title: 'Cloud & Infrastructure',
      desc: 'Microsoft Azure, cloud-hosted applications, Linux-based environments, application hosting, deployment environments and infrastructure considerations.',
    },
    {
      icon: '⚙️',
      title: 'Software & Digital Platforms',
      desc: 'Platform architecture, technical requirements, software lifecycle management, system integrations, configuration, testing, release management and technology modernization.',
    },
    {
      icon: '📊',
      title: 'Data & Analytics',
      desc: 'Google Analytics 4, Google Search Console, digital performance measurement, search analytics, data-informed decision-making and evidence-based service improvement.',
    },
    {
      icon: '🔍',
      title: 'Search & Information Management',
      desc: 'Enterprise search, indexing, information architecture, metadata, multilingual content, information management and information discovery.',
    },
    {
      icon: '🔐',
      title: 'Cybersecurity & Digital Trust',
      desc: 'Web application security, vulnerability management, security controls, identity and access management, cybersecurity considerations and risk mitigation.',
    },
    {
      icon: '♿',
      title: 'Accessibility & User Experience',
      desc: 'WCAG accessibility, inclusive design, usability, responsive experiences and user-centred digital services.',
    },
    {
      icon: '🤖',
      title: 'Emerging Technologies & Innovation',
      desc: 'Artificial intelligence, automation, intelligent applications, emerging technology platforms and new approaches to digital innovation.',
    },
  ]

  return (
    <div style={{ background: '#090d16', color: '#f8fafc', fontFamily: 'system-ui, -apple-system, sans-serif', minHeight: '100vh' }}>
      {/* TOP BAR */}
      <header style={{ position: 'sticky', top: 0, zIndex: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 24px', background: '#0f172a', borderBottom: '1px solid #1e293b' }}>
        <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://w3.org">
            <defs>
              <linearGradient id="tnrGradAbout" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
            </defs>
            <circle cx="16" cy="16" r="14.5" fill="#090d16" stroke="url(#tnrGradAbout)" strokeWidth="2" />
            <circle cx="16" cy="16" r="9.5" stroke="#1e293b" strokeWidth="1.2" />
            <circle cx="16" cy="16" r="4.5" stroke="#334155" strokeWidth="1.2" />
            <path d="M16 16L25.5 6.5" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
            <circle cx="16" cy="16" r="2.5" fill="#38bdf8" />
            <circle cx="22.5" cy="10.5" r="2" fill="#ef4444" />
          </svg>
          <span style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '-0.02em', color: '#f8fafc', lineHeight: 1 }}>
            TrueNorth<span style={{ color: '#38bdf8' }}>Radar</span>
          </span>
        </Link>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <Link
            href="/"
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              background: '#0284c7',
              color: '#fff',
              textDecoration: 'none',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            ← Back to Live Radar
          </Link>
        </div>
      </header>

      <main style={{ maxWidth: '1060px', margin: '0 auto', padding: '48px 24px 64px 24px', lineHeight: 1.75 }}>
        {/* HERO HEADER & PROFESSIONAL PROFILE */}
        <section style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px', padding: '36px', marginBottom: '36px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'center', marginBottom: '24px' }}>
            <div
              style={{
                width: '86px',
                height: '86px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '30px',
                fontWeight: 800,
                color: '#090d16',
                flexShrink: 0,
              }}
            >
              KM
            </div>
            <div style={{ flex: 1, minWidth: '260px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                FOUNDER &amp; TECHNOLOGY LEADER
              </span>
              <h1 style={{ fontSize: '34px', fontWeight: 800, margin: '4px 0 8px 0', color: '#f8fafc' }}>
                Kapil Mehta
              </h1>
              <p style={{ fontSize: '14px', fontWeight: 600, color: '#cbd5e1', margin: 0, lineHeight: 1.5 }}>
                Technology Leadership &nbsp;|&nbsp; Digital Innovation &nbsp;|&nbsp; IT Project &amp; Product Leadership &nbsp;|&nbsp; Application Development &nbsp;|&nbsp; Digital Transformation
              </p>
            </div>
          </div>

          <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#38bdf8', margin: '0 0 12px 0' }}>
            Professional Profile
          </h2>
          <p style={{ fontSize: '15.5px', color: '#e2e8f0', marginBottom: '14px' }}>
            I am a technology and digital innovation professional with more than 20 years of experience spanning IT project delivery, digital product leadership, technology modernization, application development and digital transformation across commercial and public-sector environments.
          </p>
          <p style={{ fontSize: '15.5px', color: '#cbd5e1', marginBottom: '14px' }}>
            My work sits at the intersection of business strategy, technology and innovation. I bring together strategic thinking, technical understanding and leadership to explore opportunities, address complex challenges and translate ideas into practical, scalable and impactful digital solutions.
          </p>
          <p style={{ fontSize: '15.5px', color: '#cbd5e1', marginBottom: '14px' }}>
            I am passionate about understanding how technology works, exploring emerging tools and platforms, identifying opportunities for innovation and leading initiatives that improve services, modernize operations and create better digital experiences. My experience includes providing technology direction, shaping digital products, translating business objectives into technical strategies and requirements, leading multidisciplinary teams, coordinating stakeholders and guiding solutions from initial concept through implementation and continuous improvement.
          </p>
          <p style={{ fontSize: '15.5px', color: '#cbd5e1', margin: 0 }}>
            I believe effective technology leadership is not just about managing IT projects or implementing systems. It is about understanding the bigger picture, recognizing opportunities, connecting people and ideas, making informed technology decisions and enabling innovation that delivers measurable and lasting value.
          </p>
        </section>

        {/* TECHNOLOGY KNOWLEDGE & EXPERTISE GRID (BALANCED 4x2 ON DESKTOP, ZERO EMPTY GAPS) */}
        <section style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#f8fafc', margin: '0 0 10px 0' }}>
            Technology Knowledge &amp; Expertise
          </h2>
          <p style={{ fontSize: '15px', color: '#94a3b8', margin: '0 0 22px 0' }}>
            My technology knowledge and experience span several areas of modern IT, software development and digital delivery, including:
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(225px, 1fr))', gap: '18px' }}>
            {expertiseAreas.map((item) => (
              <div key={item.title} style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '20px' }}>
                <div style={{ fontSize: '24px', marginBottom: '8px' }}>{item.icon}</div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#38bdf8', margin: '0 0 8px 0' }}>
                  {item.title}
                </h3>
                <p style={{ fontSize: '14px', color: '#cbd5e1', margin: 0, lineHeight: 1.6 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* LEADERSHIP & TRANSFORMATION PILLARS (TOP 3 EQUAL COLUMNS) */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '20px' }}>
          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '26px' }}>
            <h2 style={{ fontSize: '19px', fontWeight: 700, color: '#38bdf8', margin: '0 0 12px 0' }}>
              Technology Leadership, IT Project &amp; Product Management
            </h2>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', marginBottom: '12px' }}>
              I bring together technology leadership, business analysis, product thinking and project delivery to help organizations translate strategic objectives into effective digital solutions.
            </p>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', marginBottom: '12px' }}>
              My experience includes defining technology direction, assessing business needs, shaping product vision and priorities, evaluating technology options, developing requirements, coordinating developers and technical specialists, managing vendors, overseeing project delivery, addressing risks and guiding initiatives through implementation and operational transition.
            </p>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', margin: 0 }}>
              I value collaboration, clear communication, strategic alignment and continuous improvement. I believe successful technology initiatives require more than technical execution; they require leadership, a shared vision, sound decision-making and the ability to connect business objectives with the right technology, people and processes.
            </p>
          </div>

          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '26px' }}>
            <h2 style={{ fontSize: '19px', fontWeight: 700, color: '#38bdf8', margin: '0 0 12px 0' }}>
              Digital Transformation &amp; Innovation
            </h2>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', marginBottom: '12px' }}>
              Digital transformation is an opportunity to rethink how organizations operate, deliver services and engage with people.
            </p>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', marginBottom: '12px' }}>
              I am particularly interested in how modern technology, cloud platforms, intelligent applications, automation, data and emerging digital capabilities can be brought together to simplify complex processes, improve organizational effectiveness and create more accessible and connected digital experiences.
            </p>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', margin: 0 }}>
              I enjoy exploring new ideas, evaluating technology opportunities and identifying practical ways to apply innovation to real-world challenges. My approach is grounded in the belief that technology should serve a clear purpose and deliver tangible benefits rather than simply introduce change for its own sake.
            </p>
          </div>

          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '26px' }}>
            <h2 style={{ fontSize: '19px', fontWeight: 700, color: '#38bdf8', margin: '0 0 12px 0' }}>
              Building, Experimenting &amp; Exploring Technology
            </h2>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', marginBottom: '12px' }}>
              Beyond my professional responsibilities, I enjoy independently conceptualizing, exploring, experimenting with and building digital applications, websites and technology tools.
            </p>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', marginBottom: '12px' }}>
              I am particularly interested in developing solutions that improve access to information, simplify everyday challenges, connect knowledge and technology, and contribute to the public interest.
            </p>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', margin: 0 }}>
              This hands-on interest allows me to continuously explore new technologies, understand emerging platforms, experiment with application concepts and turn ideas into working digital solutions. I see innovation as an ongoing journey of curiosity, exploration, learning and practical application.
            </p>
          </div>
        </section>

        {/* BALANCED 2-COLUMN ROW: PERSPECTIVE ON LEADERSHIP + ARTIFICIAL INTELLIGENCE (ZERO EMPTY SPACE) */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '20px', marginBottom: '40px' }}>
          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: '10px', padding: '26px' }}>
            <h2 style={{ fontSize: '19px', fontWeight: 700, color: '#38bdf8', margin: '0 0 12px 0' }}>
              My Perspective on Technology &amp; Leadership
            </h2>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', marginBottom: '12px' }}>
              I believe technology leadership is about vision, curiosity, collaboration and the ability to turn possibilities into meaningful outcomes.
            </p>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', marginBottom: '12px' }}>
              Technology should be more than innovation for its own sake. It should solve meaningful problems, empower people, improve access to knowledge, strengthen organizations and create lasting value.
            </p>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', margin: 0 }}>
              I am motivated by opportunities to connect business strategy with technology, encourage innovation, explore new possibilities and lead the development of solutions that make a positive difference.
            </p>
          </div>

          <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '10px', padding: '26px' }}>
            <h2 style={{ fontSize: '19px', fontWeight: 700, color: '#38bdf8', margin: '0 0 12px 0' }}>
              Artificial Intelligence &amp; Intelligent Technologies
            </h2>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', marginBottom: '12px' }}>
              I have a strong interest in Artificial Intelligence and its growing role in transforming technology, business processes and digital experiences. I actively explore the capabilities of generative AI, large language models (LLMs), AI-powered tools and intelligent automation, with an interest in understanding how these technologies can be applied to real-world challenges.
            </p>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', marginBottom: '12px' }}>
              My interests include AI-assisted application development, intelligent search and information retrieval, workflow automation, data-driven insights, natural language processing and the integration of AI capabilities into digital products and services.
            </p>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', marginBottom: '12px' }}>
              I am particularly interested in moving beyond experimentation to building practical AI-powered applications that improve productivity, simplify complex tasks, make information more accessible and create meaningful value for individuals, organizations and the public.
            </p>
            <p style={{ fontSize: '14.5px', color: '#cbd5e1', margin: 0 }}>
              I see Artificial Intelligence not simply as an emerging technology, but as an important part of the next generation of software, digital services and problem-solving.
            </p>
          </div>
        </section>

        {/* ABOUT THIS WEBSITE & INDEPENDENCE DISCLAIMER */}
        <section style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '12px', padding: '32px' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            THE INITIATIVE
          </span>
          <h2 style={{ fontSize: '24px', fontWeight: 800, color: '#f8fafc', margin: '6px 0 14px 0' }}>
            🇨🇦 About This Website — Why I Built TrueNorthRadar
          </h2>
          <p style={{ fontSize: '15px', color: '#e2e8f0', marginBottom: '14px' }}>
            <strong>TrueNorthRadar</strong> was created to bridge the gap between technical cyber and network alerts and clear, practical situational awareness for everyday Canadian families, small businesses, and communities. When internet providers experience routing drops, municipal systems face cyber disruptions, or severe events impact regional utilities and supply chains, this platform brings open-source telemetry together in one accessible place.
          </p>

          <div style={{ background: '#090d16', border: '1px solid #1e293b', borderRadius: '8px', padding: '18px', marginTop: '18px', marginBottom: '22px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#f8fafc', margin: '0 0 6px 0' }}>
              ℹ️ Independence &amp; Disclaimer
            </h3>
            <p style={{ fontSize: '13.5px', color: '#94a3b8', margin: 0, lineHeight: 1.65 }}>
              TrueNorthRadar is an independent, community-built open-data initiative created by Kapil Mehta. It is not affiliated with, endorsed by, or an official portal of any federal, provincial, or municipal government agency. All telemetry is aggregated from publicly available open-intelligence sources for informational and situational awareness purposes only.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              style={{ padding: '10px 16px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#38bdf8', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}
            >
              GitHub Repository ↗
            </a>
            <Link
              href="/"
              style={{ padding: '10px 16px', borderRadius: '6px', background: '#0284c7', color: '#fff', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}
            >
              Return to Live Canadian &amp; Global Radar →
            </Link>
          </div>
        </section>
      </main>

      <footer style={{ borderTop: '1px solid #1e293b', background: '#0f172a', padding: '20px', textAlign: 'center', fontSize: '13px', color: '#94a3b8' }}>
        © {new Date().getFullYear()} TrueNorthRadar • Created by Kapil Mehta
      </footer>
    </div>
  )
}
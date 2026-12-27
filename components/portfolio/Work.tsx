export function Work(){return <>
<section className="work-section" id="work">
      <div className="container">
        <div className="work-stack">

          
          <article className="case-card case-card--white reveal">
            <div className="case-centered-head">
              <span className="case-label">TerraIgnis · NASA Space Apps Challenge 2026</span>
              <h2 className="case-title">Harmonizing NASA satellites for wildfire intelligence</h2>
              <p className="case-desc">
                A six-stage geospatial pipeline combining NASA FIRMS MODIS and VIIRS 375m observations onto an Uber H3 resolution-7 grid—producing a normalized 0–100 Burn Index, MAD anomaly detection, and <strong>Ignish</strong>, a data-grounded AI assistant.
              </p>
            </div>

            <div className="case-showcase-wrap">
              <div className="device-mockup">
                <div className="device-topbar">
                  <div className="device-dots"><span></span><span></span><span></span></div>
                  <span className="device-url">terraignis.space — NASA FIRMS + H3</span>
                </div>
                <div className="device-screen">
                  <button className="open-gallery-btn" type="button" data-project="terraignis" aria-label="Inspect TerraIgnis multi-screen overview">
                    <img src="/project/terraIgnish/all-screen.jpeg" alt="TerraIgnis multi-screen analytics dashboard" />
                  </button>
                </div>
              </div>
            </div>

            <div className="case-pill-bar">
              <div className="pill-metrics">
                <div className="pill-metric">
                  <strong>MODIS + VIIRS 375m</strong>
                  <span>NASA FIRMS Harmonized</span>
                </div>
                <div className="pill-metric">
                  <strong>H3 Res 7 · 0–100 Index</strong>
                  <span>Polars, DuckDB &amp; Parquet</span>
                </div>
                <div className="pill-metric">
                  <strong>FastAPI + React + Ignish AI</strong>
                  <span>6-Stage Anomaly Pipeline</span>
                </div>
              </div>
              <div className="pill-actions">
                <a className="pill-btn pill-btn--ghost" href="http://terraignis.space/" target="_blank" rel="noopener noreferrer">Live Site ↗</a>
                <a className="pill-btn pill-btn--ghost" href="https://www.youtube.com/watch?v=k_COZAfIkW8" target="_blank" rel="noopener noreferrer">Watch Demo ↗</a>
                <a className="pill-btn pill-btn--black" href="https://github.com/itsmdzihad/terraIgnis" target="_blank" rel="noopener noreferrer">TerraIgnis Repo →</a>
              </div>
            </div>
          </article>

          
          <article className="case-card case-card--blue reveal">
            <span className="case-label">Technical Arsenal</span>
            <h2 className="case-title" style={{maxWidth:'18ch',marginInline:'auto'}}>
              Engineering clean APIs, reactive UIs &amp; automated cloud deploys
            </h2>
            <p className="case-desc">
              From TypeScript &amp; React interfaces to Node.js, FastAPI, PostgreSQL, Prisma, Docker, and AWS EC2 CI/CD workflows—built for real users and long-term scale.
            </p>
            <div className="banner-stack-pills">
              <span className="banner-chip">React.js &amp; Next.js</span>
              <span className="banner-chip">TypeScript</span>
              <span className="banner-chip">Node.js &amp; Express</span>
              <span className="banner-chip">Python &amp; FastAPI</span>
              <span className="banner-chip">MongoDB &amp; PostgreSQL</span>
              <span className="banner-chip">Prisma ORM</span>
              <span className="banner-chip">Docker &amp; GitHub Actions</span>
              <span className="banner-chip">AWS EC2 &amp; Linux</span>
              <span className="banner-chip">C++ · Java · Kotlin</span>
            </div>
            <div className="pill-actions" style={{justifyContent:'center'}}>
              <a className="pill-btn pill-btn--glass" href="https://docs.google.com/document/d/1V4FZPQDqLVGhD4wTYHhoR4tmi9axeNv23NlrChkAczk/edit?usp=drive_link" target="_blank" rel="noopener noreferrer">Full Resume →</a>
              <a className="pill-btn pill-btn--glass" href="https://github.com/itsmdzihad" target="_blank" rel="noopener noreferrer">GitHub (@itsmdzihad) ↗</a>
            </div>
          </article>

          
          <article className="case-card case-card--cream reveal" id="proctor-case">
            <div className="case-split">
              <div>
                <span className="case-label">DIU Smart AI Proctor · Phi Galaxy</span>
                <h2 className="case-title">Intelligent proctoring &amp; academic support, 24/7</h2>
                <p className="case-desc">
                  AI-powered proctoring and student guidance platform featuring real-time English &amp; Bangla voice/text chat, PDF-grounded RAG source citations, automated priority evaluation, activity monitoring, and institution-specific admin dashboards.
                </p>
              </div>
              <div className="case-split-media">
                <div className="device-mockup">
                  <div className="device-topbar">
                    <div className="device-dots"><span></span><span></span><span></span></div>
                    <span className="device-url">smart-proctor.diu — AI Console</span>
                  </div>
                  <div className="device-screen">
                    <button className="open-gallery-btn" type="button" data-project="proctor" aria-label="View DIU Smart AI Proctor gallery">
                      <img src="/project/Diu Smart Ai Proctor/1751654420968.jpeg" alt="DIU Smart AI Proctor interface" loading="lazy" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="case-pill-bar">
              <div className="pill-metrics">
                <div className="pill-metric">
                  <strong>Voice &amp; Text Chat</strong>
                  <span>English &amp; Bangla Support</span>
                </div>
                <div className="pill-metric">
                  <strong>RAG PDF Citations</strong>
                  <span>React · Node · Express · MongoDB</span>
                </div>
                <div className="pill-metric">
                  <strong>8 UI Screens</strong>
                  <span>Institution Dashboards</span>
                </div>
              </div>
              <div className="pill-actions">
                <button className="pill-btn pill-btn--indigo open-gallery-btn" type="button" data-project="proctor">View 8 Screens →</button>
              </div>
            </div>
          </article>

          
          <article className="case-card case-card--white reveal">
            <div className="case-split case-split--reversed">
              <div>
                <span className="case-label">DIU Transport Management System · Phi Galaxy</span>
                <h2 className="case-title">A smarter way to run university transit</h2>
                <p className="case-desc">
                  End-to-end campus transportation portal built for Daffodil International University—combining bus &amp; route scheduling, seat booking, smart card &amp; subscription package creation, transaction logs, and SSLCommerz/Stripe payment flows.
                </p>
              </div>
              <div className="case-split-media">
                <div className="device-mockup">
                  <div className="device-topbar">
                    <div className="device-dots"><span></span><span></span><span></span></div>
                    <span className="device-url">transport.diu — Admin Portal</span>
                  </div>
                  <div className="device-screen">
                    <button className="open-gallery-btn" type="button" data-project="transport" aria-label="View DIU Transport Management System gallery">
                      <img src="/project/Transport Management System/1751652855917.jpeg" alt="DIU Transport Management System dashboard" loading="lazy" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="case-pill-bar">
              <div className="pill-metrics">
                <div className="pill-metric">
                  <strong>Routes &amp; Seat Booking</strong>
                  <span>Role-Based Portals</span>
                </div>
                <div className="pill-metric">
                  <strong>SSLCommerz &amp; Stripe</strong>
                  <span>React · Node · MongoDB · Firebase</span>
                </div>
                <div className="pill-metric">
                  <strong>11 UI Screens</strong>
                  <span>Analytics &amp; Card Control</span>
                </div>
              </div>
              <div className="pill-actions">
                <a className="pill-btn pill-btn--ghost" href="https://github.com/itsmdzihad/diu-transport-admin" target="_blank" rel="noopener noreferrer">Admin Repo ↗</a>
                <a className="pill-btn pill-btn--ghost" href="https://github.com/itsmdzihad/DIU-Transport" target="_blank" rel="noopener noreferrer">Backend Repo ↗</a>
                <button className="pill-btn pill-btn--black open-gallery-btn" type="button" data-project="transport">View 11 Screens →</button>
              </div>
            </div>
          </article>

          
          <div className="bento-grid">
            <article className="bento-card bento-card--crimson reveal">
              <div>
                <span className="case-label">Embedded IoT · C++</span>
                <h3>Smart Aquarium &amp; Fish Farm Monitor</h3>
                <p>
                  Hardware prototype monitoring turbidity, water level, and temperature/humidity with automated pump relays, physical calibration buttons, and live LCD telemetry.
                </p>
                <div className="pill-actions">
                  <button className="pill-btn pill-btn--glass open-gallery-btn" type="button" data-project="aquarium">View 5 Photos →</button>
                  <a className="pill-btn pill-btn--glass" href="https://github.com/itsmdzihad/aquarium-fish-farm-monitoring-system" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                </div>
              </div>
              <div className="device-mockup">
                <div className="device-topbar">
                  <div className="device-dots"><span></span><span></span><span></span></div>
                  <span className="device-url">iot-telemetry — Sensor Prototype</span>
                </div>
                <div className="device-screen">
                  <button className="open-gallery-btn" type="button" data-project="aquarium" aria-label="View Smart Aquarium hardware photos">
                    <img src="/project/Smart Aquarium Management System/1777209444112.jpeg" alt="Smart Aquarium hardware prototype" loading="lazy" />
                  </button>
                </div>
              </div>
            </article>

            <article className="bento-card bento-card--white reveal">
              <div>
                <span className="case-label">Systems &amp; DevOps Engineering</span>
                <h3>Dcam Android OBS Camera &amp; Docker EC2 CI/CD</h3>
                <p>
                  Open-source Kotlin app streaming Android cameras to OBS Studio via Wi-Fi or zero-latency USB ADB with H.264/H.265 encoding—paired with automated GitHub Actions + EC2 Docker pipelines.
                </p>
                <div className="pill-actions">
                  <a className="pill-btn pill-btn--black" href="https://github.com/itsmdzihad/Dcam" target="_blank" rel="noopener noreferrer">Dcam (Kotlin) →</a>
                  <a className="pill-btn pill-btn--ghost" href="https://github.com/itsmdzihad/docker-voting-app" target="_blank" rel="noopener noreferrer">CI/CD Pipeline ↗</a>
                </div>
              </div>
              <div className="cursor-tags">
                <span className="cursor-tag tag-coral">Kotlin · MediaCodec</span>
                <span className="cursor-tag tag-mint">OBS C++ Plugin</span>
                <span className="cursor-tag tag-lavender">GitHub Actions</span>
                <span className="cursor-tag tag-amber">Docker · AWS EC2</span>
              </div>
            </article>

            <article className="bento-card bento-card--orange reveal" id="experience-card">
              <div>
                <span className="case-label">Experience &amp; Education</span>
                <h3>Mentoring developers &amp; shipping production software</h3>
                <div className="exp-mini-list">
                  <div className="exp-mini-item">
                    <strong>Volunteer Web Instructor — Programming Hero</strong>
                    <span>Aug 2026 – Present · Live React, Hooks, Zod &amp; JS debugging</span>
                  </div>
                  <div className="exp-mini-item">
                    <strong>Full Stack Developer — Phi Galaxy</strong>
                    <span>Aug 2024 – Jul 2025 · End-to-end architecture &amp; delivery</span>
                  </div>
                  <div className="exp-mini-item">
                    <strong>B.Sc. in Software Engineering — DIU</strong>
                    <span>May 2024 – Present · Dhaka, Bangladesh (English &amp; Bangla)</span>
                  </div>
                </div>
              </div>
              <div className="pill-actions">
                <a className="pill-btn pill-btn--glass" href="https://docs.google.com/document/d/1V4FZPQDqLVGhD4wTYHhoR4tmi9axeNv23NlrChkAczk/edit?usp=drive_link" target="_blank" rel="noopener noreferrer">View Full Resume ↗</a>
              </div>
            </article>

            <article className="bento-card bento-card--gray reveal">
              <div>
                <span className="case-label">Open Source · @itsmdzihad</span>
                <h3>50+ Repositories Across Web, AI &amp; Systems</h3>
                <p>
                  Includes <strong>CodePath</strong> (Next.js + Prisma + PostgreSQL), <strong>E-Nursery</strong>, <strong>AI CV Checker</strong>, <strong>DIU Connect &amp; Recover</strong>, <strong>WhatsUp Socket.io Chat</strong>, and <strong>Total Manufacturer</strong>.
                </p>
                <div className="pill-actions">
                  <a className="pill-btn pill-btn--black" href="#github">Browse Repositories ↓</a>
                  <a className="pill-btn pill-btn--ghost" href="https://github.com/itsmdzihad?tab=repositories" target="_blank" rel="noopener noreferrer">All on GitHub ↗</a>
                </div>
              </div>
              <div className="cursor-tags">
                <span className="cursor-tag tag-lavender">Next.js + Prisma</span>
                <span className="cursor-tag tag-mint">Socket.io Chat</span>
                <span className="cursor-tag tag-amber">Stripe / MERN</span>
                <span className="cursor-tag tag-coral">Java &amp; C++</span>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
</>}

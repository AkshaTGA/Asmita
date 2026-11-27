import PageHeader from '../../../components/common/PageHeader';
import './accommodation.css';
import React, { useEffect, useRef, useState } from 'react';
import { accommodationService } from '../services/accommodation.service';
import {
  Home,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Compass,
  Clock,
  MapPin,
  AlertCircle,
  HelpCircle,
  Phone,
  ShieldCheck,
  Building2,
  Sparkles,
  ArrowRight,
  Plus
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMedia, useReveal } from '../../home/hooks/useScrollFx';

export default function AccommodationPage() {
  const [data, setData] = useState(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [completed, setCompleted] = useState(false);
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const pillsRef = useRef(null);
  const slidePills = (dir) => {
    const el = pillsRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: 'smooth' });
  };

  // Desktop: the route card pins and page scroll walks through the steps
  // (same idea as the homepage dates). Phones: every step stacks and fades in.
  const wide = useMedia('(min-width: 1000px)');
  const routeRef = useRef(null);
  const rootRef = useRef(null);
  const stepCount = data?.steps?.length || 0;
  useReveal(rootRef, [data, wide]);

  useEffect(() => {
    if (!wide || !stepCount) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = routeRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const p = Math.max(0, Math.min(0.9999, -r.top / span));
      const idx = Math.floor(p * stepCount);
      setCurrentStepIndex((prev) => (prev === idx ? prev : idx));
      if (r.top > 0) setCompleted(false);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
    };
  }, [wide, stepCount]);

  /** Jump to a step: on desktop scroll to its slice of the pinned section. */
  const goToStep = (idx) => {
    setCompleted(false);
    setCurrentStepIndex(idx);
    const el = routeRef.current;
    if (!wide || !el || !stepCount) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + ((idx + 0.5) / stepCount) * span, behavior: 'smooth' });
  };

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const res = await accommodationService.getOverview();
        if (res?.data) {
          setData(res.data);
          if (res.data.blocks?.length > 0) {
            setSelectedBlockId(res.data.blocks[0].id);
          }
        }
      } catch (e) {
        console.error('Accommodation load error:', e);
      } finally {
        setLoading(false);
      }
    };

    fetchOverview();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading demo accommodation walkthrough...</p>
      </div>
    );
  }

  const steps = data?.steps || [];
  const blocks = data?.blocks || [];
  const currentStep = steps[currentStepIndex];
  const progressPercent = steps.length > 0 ? Math.round(((currentStepIndex + 1) / steps.length) * 100) : 0;

  const handleNext = () => {
    if (currentStepIndex < steps.length - 1) goToStep(currentStepIndex + 1);
    else setCompleted(true);
  };

  const handlePrev = () => {
    if (completed) setCompleted(false);
    else if (currentStepIndex > 0) goToStep(currentStepIndex - 1);
  };

  const handleRestart = () => goToStep(0);

  const selectedBlock = blocks.find((b) => b.id === selectedBlockId) || blocks[0];

  const stepNo = completed ? steps.length : currentStepIndex + 1;
  const pct = completed ? 100 : progressPercent;
  const amenitiesOf = (b) => (Array.isArray(b?.amenities) ? b.amenities.filter(Boolean) : []);

  return (
    <div className="ax-acc space-y-12 pb-12" ref={rootRef}>
      <PageHeader
        kicker="Arrival day guide"
        title="Accommodation"
        description="How a visiting delegation gets in, settles in, and finds its way on arrival day, step by step."
      />

      {/* 1. ARRIVAL ROUTE */}
      <section aria-labelledby="acc-route" className="space-y-5">
        <div className="ax-acc__head">
          <p className="ax-acc__kicker">Step by step</p>
          <h2 id="acc-route" className="ax-acc__h2">Your arrival route</h2>
        </div>

        {!wide ? (
          <ol className="ax-acc__list">
            {steps.map((st, idx) => (
              <li key={st.id} className="ax-acc__card ax-acc__item" data-reveal>
                <figure className="ax-acc__photo ax-acc__photo--sm">
                  <img
                    src={st.image_url || '/images/cover.jpg'}
                    alt={st.title}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = '/images/cover.jpg';
                    }}
                  />
                  <span className="ax-acc__photo-num" aria-hidden="true">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </figure>
                <div className="ax-acc__item-body">
                  <p className="ax-acc__kicker">
                    Step {idx + 1} of {steps.length}
                  </p>
                  <h3 className="ax-acc__h3">{st.title}</h3>
                  {st.description && <p className="ax-acc__lead">{st.description}</p>}
                  <div className="ax-acc__metrics">
                    <div className="ax-acc__metric">
                      <span>From</span>
                      <b>{st.start_facility_name || '-'}</b>
                    </div>
                    <div className="ax-acc__metric">
                      <span>To</span>
                      <b>{st.destination_facility_name || '-'}</b>
                    </div>
                    <div className="ax-acc__metric ax-acc__metric--hot">
                      <span>Walk</span>
                      <b>
                        {st.distance_meters ?? 0} m · ~{st.estimated_minutes ?? 0} min
                      </b>
                    </div>
                  </div>
                  {st.landmarks && (
                    <p className="ax-acc__landmarks">
                      <Compass aria-hidden="true" />
                      <span>
                        <b>Look out for:</b> {st.landmarks}
                      </span>
                    </p>
                  )}
                </div>
              </li>
            ))}
            {steps.length === 0 && (
              <p className="ax-acc__empty">The arrival route will be published here before the meet.</p>
            )}
          </ol>
        ) : (
          <div
            ref={routeRef}
            className="ax-acc__pinwrap"
            style={{ height: `${Math.max(1, steps.length) * 85 + 100}vh` }}
          >
            <div className="ax-acc__pin">
              <div className="ax-acc__tl">
                {/* LEFT: the current step, swaps as you scroll */}
                <div className="ax-acc__tl-left">
                  {currentStep ? (
                    <div className="ax-acc__tl-cur" key={currentStep.id}>
                      <div className="ax-acc__tl-big">
                        <b>{String(stepNo).padStart(2, '0')}</b>
                        <span>
                          of {String(steps.length).padStart(2, '0')}
                          <br />
                          steps
                        </span>
                      </div>
                      <h3 className="ax-acc__h3">{currentStep.title}</h3>
                      {currentStep.description && <p className="ax-acc__lead">{currentStep.description}</p>}
                      <div className="ax-acc__metrics">
                        <div className="ax-acc__metric">
                          <span>From</span>
                          <b>{currentStep.start_facility_name || '-'}</b>
                        </div>
                        <div className="ax-acc__metric">
                          <span>To</span>
                          <b>{currentStep.destination_facility_name || '-'}</b>
                        </div>
                        <div className="ax-acc__metric ax-acc__metric--hot">
                          <span>Walk</span>
                          <b>
                            {currentStep.distance_meters ?? 0} m · ~{currentStep.estimated_minutes ?? 0} min
                          </b>
                        </div>
                      </div>
                      {currentStep.landmarks && (
                        <p className="ax-acc__landmarks">
                          <Compass aria-hidden="true" />
                          <span>
                            <b>Look out for:</b> {currentStep.landmarks}
                          </span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="ax-acc__empty">The arrival route will be published here before the meet.</p>
                  )}
                </div>

                {/* MIDDLE: vertical rail that fills as you scroll */}
                <div className="ax-acc__rail" aria-hidden="true">
                  <i style={{ transform: `scaleY(${steps.length > 1 ? currentStepIndex / (steps.length - 1) : 1})` }} />
                  {steps.map((st, idx) => (
                    <span
                      key={st.id}
                      className={`ax-acc__node ${idx <= currentStepIndex ? 'is-on' : ''}`}
                      style={{ top: `${steps.length > 1 ? (idx / (steps.length - 1)) * 100 : 0}%` }}
                    />
                  ))}
                </div>

                {/* RIGHT: every step, current one lit */}
                <ol className="ax-acc__tl-list">
                  {steps.map((st, idx) => (
                    <li key={st.id}>
                      <button
                        type="button"
                        className={`ax-acc__tl-item ${idx === currentStepIndex ? 'is-on' : ''} ${idx < currentStepIndex ? 'is-past' : ''}`}
                        onClick={() => goToStep(idx)}
                      >
                        <b>{String(idx + 1).padStart(2, '0')}</b>
                        <span>{st.title}</span>
                      </button>
                    </li>
                  ))}
                </ol>

                {/* photo for the current step */}
                {currentStep && (
                  <figure className="ax-acc__photo ax-acc__tl-photo" key={`ph-${currentStep.id}`}>
                    <img
                      src={currentStep.image_url || '/images/cover.jpg'}
                      alt={currentStep.title}
                      onError={(e) => {
                        e.currentTarget.src = '/images/cover.jpg';
                      }}
                    />
                  </figure>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. HOSTEL WINGS */}
      {blocks.length > 0 && (
        <section aria-labelledby="acc-wings" className="space-y-5">
          <div className="ax-acc__head">
            <p className="ax-acc__kicker">Where you will stay</p>
            <h2 id="acc-wings" className="ax-acc__h2">Hostel wings</h2>
          </div>

          <div className="ax-acc__chips" role="tablist" aria-label="Hostel wings">
            {blocks.map((block) => (
              <button
                key={block.id}
                type="button"
                role="tab"
                aria-selected={selectedBlock?.id === block.id}
                className={`ax-acc__chip ${selectedBlock?.id === block.id ? 'is-on' : ''}`}
                onClick={() => setSelectedBlockId(block.id)}
              >
                <Building2 aria-hidden="true" /> {block.name}
              </button>
            ))}
          </div>

          {selectedBlock && (
            <div className="ax-acc__wing" key={selectedBlock.id}>
              <div className="ax-acc__card ax-acc__wing-main">
                <div className="ax-acc__wing-top">
                  <h3 className="ax-acc__h3">{selectedBlock.name}</h3>
                  {selectedBlock.gender && <span className="ax-acc__tag">{selectedBlock.gender}</span>}
                </div>
                <p className="ax-acc__lead">
                  {selectedBlock.instructions ||
                    'Report to the registration desk first; volunteers will walk your delegation to this wing.'}
                </p>
                <div className="ax-acc__fill">
                  <div className="ax-acc__fill-top">
                    <span>Beds allocated</span>
                    <b>
                      {selectedBlock.allocated ?? 0} / {selectedBlock.capacity ?? 0}
                    </b>
                  </div>
                  <div className="ax-acc__bar" aria-hidden="true">
                    <i
                      style={{
                        width: `${
                          selectedBlock.capacity
                            ? Math.min(100, Math.round(((selectedBlock.allocated || 0) / selectedBlock.capacity) * 100))
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
                {amenitiesOf(selectedBlock).length > 0 && (
                  <div className="ax-acc__amenities">
                    {amenitiesOf(selectedBlock).map((am, i) => (
                      <span key={i}>
                        <ShieldCheck aria-hidden="true" /> {am}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="ax-acc__card ax-acc__wing-side">
                <p className="ax-acc__kicker">Timings &amp; contact</p>
                <dl className="ax-acc__dl">
                  <div>
                    <dt><Clock aria-hidden="true" /> Check-in</dt>
                    <dd>{selectedBlock.check_in_time || '-'}</dd>
                  </div>
                  <div>
                    <dt><Clock aria-hidden="true" /> Check-out</dt>
                    <dd>{selectedBlock.check_out_time || '-'}</dd>
                  </div>
                  <div>
                    <dt><Home aria-hidden="true" /> Capacity</dt>
                    <dd>{selectedBlock.capacity ?? '-'} beds</dd>
                  </div>
                  <div>
                    <dt><ShieldCheck aria-hidden="true" /> Warden</dt>
                    <dd>{selectedBlock.contact_person || 'Accommodation desk'}</dd>
                  </div>
                </dl>
                {selectedBlock.contact_phone && (
                  <a className="ax-acc__call" href={`tel:${selectedBlock.contact_phone.replace(/\s+/g, '')}`}>
                    <Phone aria-hidden="true" /> {selectedBlock.contact_phone}
                  </a>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. FAQ, same accordion as the homepage */}
      {Array.isArray(data?.faqs) && data.faqs.length > 0 && (
        <section aria-labelledby="acc-faq" className="space-y-5">
          <div className="ax-acc__head">
            <p className="ax-acc__kicker">Good to know</p>
            <h2 id="acc-faq" className="ax-acc__h2">Arrival questions</h2>
          </div>
          <AccFaq faqs={data.faqs} />
        </section>
      )}
    </div>
  );
}

function AccFaq({ faqs }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="ax-acc__faq">
      {faqs.map((f, i) => {
        const isOpen = open === i;
        return (
          <div key={i} className={`ax-qa ${isOpen ? 'is-open' : ''}`}>
            <h3 className="ax-qa__h">
              <button type="button" className="ax-qa__q" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? -1 : i)}>
                <span className="ax-qa__n">{String(i + 1).padStart(2, '0')}</span>
                <span className="ax-qa__text">{f.q}</span>
                <span className="ax-qa__icon" aria-hidden="true">
                  <Plus />
                </span>
              </button>
            </h3>
            <div className="ax-qa__a" inert={isOpen ? undefined : ''}>
              <div>
                <p>{f.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

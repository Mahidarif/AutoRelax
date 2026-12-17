import { useState, useRef, useEffect } from 'react';
import desktopVideo from '../assests/videos/1105-optimized.mp4';
import mobileVideo from '../assests/videos/1105-mobile.mp4';
import videoPoster from '../assests/videos/1105-poster.webp';
import './HomeVideoShowcase.css';

const HomeVideoShowcase = () => {
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const userPausedRef = useRef(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    setIsMobile(mediaQuery.matches);
    setPrefersReducedMotion(motionQuery.matches);

    const handleResize = (e) => setIsMobile(e.matches);
    const handleMotion = (e) => setPrefersReducedMotion(e.matches);

    mediaQuery.addEventListener('change', handleResize);
    motionQuery.addEventListener('change', handleMotion);
    return () => {
      mediaQuery.removeEventListener('change', handleResize);
      motionQuery.removeEventListener('change', handleMotion);
    };
  }, []);

  // 1. Lazy-load the video source only when the user scrolls near this section
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const loadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoad(true);
          loadObserver.disconnect();
        }
      },
      { rootMargin: '250px 0px' }
    );

    loadObserver.observe(el);
    return () => loadObserver.disconnect();
  }, []);

  // 2. Auto-play silently when in view and auto-pause when scrolled away
  useEffect(() => {
    const el = sectionRef.current;
    const video = videoRef.current;
    if (!el || !video || !shouldLoad) return;

    const playObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        if (entry.isIntersecting) {
          if (!prefersReducedMotion && !userPausedRef.current) {
            video.play().catch(() => {
              /* Autoplay may be blocked by browser settings; poster + play button remain available */
            });
          }
        } else if (!video.paused) {
          video.pause();
        }
      },
      { threshold: 0.35 }
    );

    playObserver.observe(el);
    return () => playObserver.disconnect();
  }, [shouldLoad, prefersReducedMotion]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (!shouldLoad) {
      setShouldLoad(true);
    }

    if (video.paused) {
      userPausedRef.current = false;
      video.play().catch(() => {});
    } else {
      userPausedRef.current = true;
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.requestFullscreen) {
      video.requestFullscreen();
    } else if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    }
  };

  const videoSrc = isMobile ? mobileVideo : desktopVideo;

  return (
    <section
      ref={sectionRef}
      className="home-video-section"
      aria-label="Engine Lubrication Showcase Video"
    >
      <div className="container">
        <div className="home-video-header">
          <span className="home-video-eyebrow">Precision In Motion</span>
          <h2 className="home-video-title">Protection You Can See</h2>
          <p className="home-video-subtitle">
            Watch how high-performance engine oil coats and protects vital moving components under
            extreme heat and pressure.
          </p>
        </div>

        <div className="home-video-frame">
          <video
            ref={videoRef}
            className="home-video-player"
            poster={videoPoster}
            muted={isMuted}
            loop
            playsInline
            preload={shouldLoad ? 'metadata' : 'none'}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onClick={togglePlay}
            src={shouldLoad ? videoSrc : undefined}
          />

          {!isPlaying && (
            <button
              type="button"
              className="home-video-center-play"
              onClick={togglePlay}
              aria-label="Play showcase video"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="7 4 20 12 7 20 7 4" />
              </svg>
            </button>
          )}

          <div className="home-video-controls">
            <button
              type="button"
              className="home-video-ctrl-btn"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="7 4 20 12 7 20 7 4" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className="home-video-ctrl-btn"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute video' : 'Mute video'}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              )}
            </button>

            <button
              type="button"
              className="home-video-ctrl-btn"
              onClick={handleFullscreen}
              aria-label="Enter fullscreen"
              title="Fullscreen"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 3 21 3 21 9" />
                <polyline points="9 21 3 21 3 15" />
                <line x1="21" y1="3" x2="14" y2="10" />
                <line x1="3" y1="21" x2="10" y2="14" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HomeVideoShowcase;

import { useState, useRef, useEffect } from 'react';
import desktopVideo from '../assests/videos/1105-optimized.mp4';
import mobileVideo from '../assests/videos/1105-mobile.mp4';
import videoPoster from '../assests/videos/1105-poster.webp';
import './HomeVideoShowcase.css';

const HomeVideoShowcase = () => {
  const videoRef = useRef(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    setIsMobile(mediaQuery.matches);

    const handleResize = (e) => setIsMobile(e.matches);
    mediaQuery.addEventListener('change', handleResize);
    return () => mediaQuery.removeEventListener('change', handleResize);
  }, []);

  const videoSrc = isMobile ? mobileVideo : desktopVideo;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.play().catch(() => {
      /* Autoplay may be blocked by browser policy until user interaction */
    });
  }, [videoSrc]);

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  return (
    <section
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
            autoPlay
            muted={isMuted}
            loop
            playsInline
            disablePictureInPicture
            controlsList="nodownload nofullscreen noremoteplayback"
            preload="auto"
            src={videoSrc}
          />

          <div className="home-video-controls">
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
          </div>
        </div>
      </div>
    </section>
  );
};

export default HomeVideoShowcase;

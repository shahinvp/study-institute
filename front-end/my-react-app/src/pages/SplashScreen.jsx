import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './SplashScreen.css';

const SplashScreen = ({ onComplete }) => {
  const navigate = useNavigate();
  const videoRef = useRef(null);

  const handleVideoEnd = () => {
    if (onComplete) onComplete();
    navigate('/');
  };

  const [videoSrc, setVideoSrc] = React.useState('/intro.mp4');

  useEffect(() => {
    // Determine which video to show based on screen width on initial load
    if (window.innerWidth <= 768) {
      setVideoSrc('/indro_mobile.mp4');
    }

    if (videoRef.current) {
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.error("Autoplay prevented by browser:", error);
          handleVideoEnd(); // Skip if it still fails
        });
      }
    }
  }, []);

  return (
    <div className="splash-screen-container">
      <video
        ref={videoRef}
        className="splash-video"
        autoPlay
        muted
        playsInline
        onEnded={handleVideoEnd}
        disablePictureInPicture
        controlsList="nodownload nofullscreen noremoteplayback"
      >
        <source src={videoSrc} type="video/mp4" />
      </video>
    </div>
  );
};

export default SplashScreen;

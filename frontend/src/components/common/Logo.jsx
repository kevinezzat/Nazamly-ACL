import { useRef } from 'react';
import useTheme from '../../hooks/useTheme';
import darkLogo from '../../assets/logo.png';
import lightLogo from '../../assets/lightlogo.svg';

/**
 * Logo that swaps image based on theme. Uses the bundled `lightlogo.svg`
 * when the site is in light mode, and falls back to the dark `logo.png`.
 */
export default function Logo({ className = 'h-8 w-auto', alt = 'Nazamly Logo' }) {
  const { theme } = useTheme();
  const imgRef = useRef(null);

  const src = theme === 'light' ? lightLogo : darkLogo;

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      className={className}
      onError={() => {
        if (imgRef.current && imgRef.current.src !== darkLogo) {
          imgRef.current.src = darkLogo;
        }
      }}
    />
  );
}

import { useTheme } from '@/context/ThemeContext';

/**
 * The handwritten "startling spelling" logo: solid lettering with the star
 * coloured in with crayon, the same at every size. High contrast gets a solid
 * star too.
 *
 * `surface` overrides the theme where the logo sits on a different colour.
 */
export const Logo = ({ className = '', surface, alt = 'Startling Spelling' }) => {
  const { theme } = useTheme();
  const dark = surface ? surface === 'dark' : theme === 'dark' || theme === 'highContrast';
  const src = `/brand/logo-${theme === 'highContrast' ? 'flat-' : ''}on-${dark ? 'dark' : 'light'}.svg`;
  return <img src={src} alt={alt} width="1193" height="232" className={`block h-auto ${className}`} />;
};

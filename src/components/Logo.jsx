import { useTheme } from '@/context/ThemeContext';

/**
 * The handwritten "brighter spellers" logo: soft pencil on light pages, chalk on
 * dark ones. Small screens and high contrast get the same drawing in solid
 * lines, because the texture goes fuzzy at small sizes.
 *
 * `surface` overrides the theme where the logo sits on a different colour.
 */
export const Logo = ({ className = '', surface, alt = 'Brighter Spellers' }) => {
  const { theme } = useTheme();
  const dark = surface ? surface === 'dark' : theme === 'dark' || theme === 'highContrast';
  const flat = `/brand/logo-flat-on-${dark ? 'dark' : 'light'}.svg`;
  const drawn = theme === 'highContrast' ? flat : `/brand/logo-${dark ? 'chalk' : 'pencil'}.webp`;
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={flat} />
      <img src={drawn} alt={alt} width="1249" height="232" className={`block h-auto ${className}`} />
    </picture>
  );
};

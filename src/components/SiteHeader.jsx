import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Compass,
  Dices,
  GraduationCap,
  Info, Tag,
  ListChecks,
  ListPlus,
  Menu,
  MessageCircleQuestion,
  MessageSquarePlus,
  Sparkles,
  Trophy,
  UserRound,
  Users,
} from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useScrolled } from '@/hooks/useScrolled';
import { LearnerMenu } from '@/components/LearnerMenu';
import { Logo } from '@/components/Logo';
import { AccessibilityMenu } from '@/components/AccessibilityMenu';
import { useAccount } from '@/lib/useAccount';
import { classMode } from '@/lib/classStore';

// One header for every page, and one list behind both the bar and the
// menu, so a link can never be in one and missing from the other.
const MENU_SECTIONS = [
  {
    title: 'Practise',
    items: [
      { label: 'Spelling challenges', to: '/#years', icon: ListChecks },
      { label: 'Play a game', to: '/play', icon: Dices },
      { label: 'Find your level', to: '/find-your-level', icon: Compass },
      { label: 'Make a lesson', to: '/make', icon: ListPlus },
      { label: 'My progress', to: '/progress', icon: Trophy },
      ...(classMode() === 'off' ? [] : [{ label: 'Your classes', to: '/classes', icon: Users }]),
    ],
  },
  {
    title: 'How it works',
    items: [
      { label: "What's included", to: '/how-it-works#features', icon: Sparkles },
      { label: 'How it works', to: '/how-it-works', icon: BookOpen },
      { label: 'For educators', to: '/for-educators', icon: GraduationCap },
    ],
  },
  {
    title: 'More',
    items: [
      { label: 'FAQs', to: '/faq', icon: MessageCircleQuestion },
      { label: 'Prices', to: '/pricing', icon: Tag },
      { label: 'About', to: '/about', icon: Info },
      { label: 'Feedback', to: '/feedback', icon: MessageSquarePlus },
    ],
  },
];

// Four in the bar itself: what a visitor came to do, and the two pages a
// parent or teacher reads before starting. The rest are a click away in
// the menu, which is on every width, and all of them are in the footer.
const PRIMARY = ['/#years', '/make', '/how-it-works', '/for-educators'];
const ALL_ITEMS = MENU_SECTIONS.flatMap((section) => section.items);
const BAR_NAV = PRIMARY.map((to) => ALL_ITEMS.find((item) => item.to === to)).filter(Boolean);

const MenuLink = ({ item, current, onClick }) => {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      onClick={onClick}
      aria-current={current ? 'page' : undefined}
      className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-base font-medium text-foreground transition-colors duration-200 hover:bg-foreground/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-foreground/5 text-primary transition-colors duration-200 group-hover:bg-primary/15"
        aria-hidden="true"
      >
        <Icon className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.8} />
      </span>
      {item.label}
    </Link>
  );
};

// The menu is a full-width panel that slides out from under the header's
// own line, not a dialog in the middle of the screen: it belongs to the bar
// it opens from, so it keeps the page's width and the header stays put
// above it. Its top is the measured header height, so it still lands on
// that line at any text size.
const MainMenu = ({ account, pathname }) => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-secondary text-foreground transition-colors hover:border-primary/50 data-[state=open]:border-primary data-[state=open]:bg-primary/15"
          aria-label="Open menu"
          data-testid="mobile-menu-button"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </SheetTrigger>
      <SheetContent
        side="top"
        overlayClassName="menu-scrim"
        className="menu-panel sheet-solid top-[var(--header-height,4.75rem)] max-h-[75vh] overflow-y-auto border-b border-border p-0"
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <nav
          aria-label="Menu"
          className="mx-auto grid max-w-7xl grid-cols-1 gap-x-10 gap-y-7 px-5 pb-9 pt-7 sm:grid-cols-2 sm:px-8 lg:grid-cols-3"
          data-testid="mobile-menu"
        >
          {MENU_SECTIONS.map((section) => (
            <div key={section.title}>
              <h2 className="border-b border-border px-3 pb-2 text-sm font-medium text-muted-foreground">
                {section.title}
              </h2>
              <div className="mt-2 space-y-0.5">
                {section.items.map((item) => (
                  <MenuLink
                    key={item.to}
                    item={item}
                    current={item.to === pathname}
                    onClick={close}
                  />
                ))}
                {section.title === 'More' && account.enabled && account.ready && (
                  <MenuLink
                    item={{
                      label: account.user ? 'Account' : 'Sign in',
                      to: '/account',
                      icon: UserRound,
                    }}
                    current={pathname === '/account'}
                    onClick={close}
                  />
                )}
              </div>
            </div>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
};

export const SiteHeader = () => {
  const scrolled = useScrolled();
  // The flyout menu hangs off the bottom of the bar, so it needs the bar's
  // real height: it changes with the text-size setting, and on a phone the
  // nav wraps. Measured rather than assumed.
  const headerRef = useRef(null);
  const { pathname } = useLocation();
  const account = useAccount();

  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const apply = () =>
      document.documentElement.style.setProperty('--header-height', `${el.offsetHeight}px`);
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const skipToMain = (e) => {
    const main = document.getElementById('main');
    if (!main) return;
    e.preventDefault();
    main.focus();
    main.scrollIntoView();
  };

  return (
    <>
    <a
      href="#main"
      onClick={skipToMain}
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      data-testid="skip-link"
    >
      Skip to main content
    </a>
    <header
      ref={headerRef}
      className="material-bar fixed inset-x-0 top-0 z-[60]"
      data-scrolled={scrolled}
      data-testid="site-header"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-4 sm:gap-6 sm:px-8">
        <Link
          to="/"
          className="-my-1.5 shrink-0"
          aria-label="Startling Spelling home"
          data-site-logo
        >
          <Logo alt="" className="w-[min(11.5rem,calc(100vw-11.75rem))] md:w-[15rem] lg:w-[11.5rem] xl:w-[15rem]" />
        </Link>
        <div className="flex items-center gap-1.5 whitespace-nowrap sm:gap-3">
          <nav
            className="hidden items-center gap-5 whitespace-nowrap xl:gap-7 text-sm font-light text-muted-foreground lg:flex"
            aria-label="Primary"
          >
            {BAR_NAV.map((item) => {
              const current = item.to === pathname;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={current ? 'page' : undefined}
                  className={`relative py-1 transition-colors duration-300 hover:text-foreground ${current ? 'font-medium text-foreground after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-primary' : ''}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          {/* "My progress" now lives inside the "Start practising" menu
              below -- there isn't room for its own pill at every header
              width, and it belongs next to the learner switcher anyway. */}
          {/* Sign in stays in the reduced header even when accounts haven't
              been configured yet -- /account explains that gracefully. */}
          <Link
            to="/account"
            className="hidden rounded-full border border-border bg-muted/40 px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 xl:inline-block"
            data-testid="header-account-link"
          >
            {account.user ? 'Account' : 'Sign in'}
          </Link>
          <AccessibilityMenu />
          <LearnerMenu />
          <MainMenu account={account} pathname={pathname} />
        </div>
      </div>
    </header>
    </>
  );
};

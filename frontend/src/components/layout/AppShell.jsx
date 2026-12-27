import { Container } from './Container';

export function AppShell({ header, children, footer }) {
  return (
    <div className="flex min-h-[100dvh] w-full flex-col overflow-x-clip">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {header ? (
        <header className="w-full pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Container>{header}</Container>
        </header>
      ) : null}

      <main
        id="main-content"
        tabIndex={-1}
        className="w-full flex-1 py-[var(--gutter-y)] focus:outline-none"
      >
        <Container>{children}</Container>
      </main>

      {footer ? (
        <footer className="w-full pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Container>{footer}</Container>
        </footer>
      ) : null}
    </div>
  );
}

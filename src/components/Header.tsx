import { useQueryClient } from '@tanstack/react-query';
import { NavLink, useNavigate } from 'react-router';
import { gql } from '../lib/graphql';
import { meQueryKey, useMe } from '../lib/hooks';
import { LogoutDocument } from '../lib/queries';
import { setTheme, useTheme } from '../lib/theme';
import { announce } from '../store/announcer';
import { selectCount, useCart } from '../store/cart';
import { Icon } from './Icon';
import './Header.css';

export function Logo() {
  return (
    <svg
      className="logo-mark"
      viewBox="0 0 64 64"
      width="36"
      height="36"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="14" fill="var(--accent)" />
      <path
        fill="none"
        stroke="var(--on-accent)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M10 14h6l6 26h24l5-18H19"
      />
      <circle cx="25" cy="49" r="4" fill="var(--on-accent)" />
      <circle cx="43" cy="49" r="4" fill="var(--on-accent)" />
      <path stroke="var(--on-accent)" strokeWidth="4" strokeLinecap="round" d="M35 23v12M29 29h12" />
    </svg>
  );
}

export function Header() {
  const count = useCart(selectCount);
  const openCart = useCart((s) => s.open);
  const theme = useTheme();
  const { data: me } = useMe();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const next = theme === 'dark' ? 'light' : 'dark';

  const logout = async () => {
    await gql(LogoutDocument);
    queryClient.setQueryData(meQueryKey, null);
    queryClient.removeQueries({ queryKey: ['orders'] });
    announce('You’re logged out.');
    void navigate('/');
  };

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <NavLink to="/" className="brand" viewTransition>
          <Logo />
          <span className="brand-word">shopr</span>
          <span className="sr-only">, home</span>
        </NavLink>

        <nav aria-label="Main" className="site-nav">
          <ul>
            <li>
              <NavLink to="/" end viewTransition>
                Shop
              </NavLink>
            </li>
            {me ? (
              <>
                <li>
                  <NavLink to="/orders" viewTransition>
                    Orders
                  </NavLink>
                </li>
                <li>
                  <button type="button" className="nav-button" onClick={() => void logout()}>
                    Log out<span className="sr-only"> {me.firstName}</span>
                  </button>
                </li>
              </>
            ) : (
              <li>
                <NavLink to="/login" viewTransition>
                  Log in
                </NavLink>
              </li>
            )}
          </ul>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme(next)}
            aria-label={`Switch to ${next} theme`}
            title={`Switch to ${next} theme`}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <button
            type="button"
            className="cart-btn btn btn-primary"
            onClick={openCart}
            aria-haspopup="dialog"
          >
            <Icon name="cart" />
            {/* Name is built from visible text ("Cart 2") + hidden "items", so it matches what's on screen (WCAG 2.5.3). */}
            <span className="cart-btn-label">Cart</span>
            <span className="cart-count mono" key={count}>
              {count}
            </span>
            <span className="sr-only"> {count === 1 ? 'item' : 'items'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

import { Link } from 'react-router';
import { Logo } from './Header';
import './Footer.css';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-inner">
        <div className="footer-brand">
          <Logo />
          <p>
            <strong>shopr</strong>, small things, fast.
            <br />A portfolio store by{' '}
            <a href="https://github.com/leoelicos" rel="noopener">
              Leo Wong
            </a>
            .
          </p>
        </div>
        <nav aria-label="Footer">
          <ul>
            <li>
              <Link to="/">Shop all</Link>
            </li>
            <li>
              <Link to="/orders">Your orders</Link>
            </li>
            <li>
              <a href="https://github.com/leoelicos/shopr" rel="noopener">
                Source on GitHub
              </a>
            </li>
          </ul>
        </nav>
        <p className="footer-note">
          Payments run in Stripe <strong>test mode</strong>. Use card 4242 4242 4242 4242, any future date and
          any CVC. Nothing is shipped.
        </p>
      </div>
    </footer>
  );
}

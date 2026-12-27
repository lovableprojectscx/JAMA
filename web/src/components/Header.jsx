import { Store, UtensilsCrossed } from 'lucide-react';
import logoJama from '../assets/jama-logo.png';

export default function Header() {
  return (
    <header className="header">
      <div className="header__interior">
        <a className="header__marca" href="/" aria-label="JAMA, inicio">
          <img className="header__logo" src={logoJama} alt="JAMA" width="92" height="44" />
        </a>
        <nav className="header__nav" aria-label="Navegación principal">
          <a className="header__link" href="/catalogo">
            <UtensilsCrossed size={15} aria-hidden="true" />
            <span>Catálogo</span>
          </a>
          <a className="header__cta press" href="/negocios">
            <Store aria-hidden="true" />
            <span>Para negocios</span>
          </a>
        </nav>
      </div>
    </header>
  );
}

import { Link } from '../../../context/RouterContext';
import { useSite } from '../../../context/SiteContext';
import { InstagramIcon, WhatsAppIcon } from '../../common/SocialIcons';

export default function Footer() {
  const { content, whatsappUrl, instagramUrl } = useSite();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div>
            <Link className="footer__brand" to="/">
              <img className="footer__logo" src="/logo.png" alt="Create & Crave logo" />
              <span>{content.brandName}</span>
            </Link>
            <p className="footer__desc">{content.footer.description}</p>
          </div>
          <div className="footer__col">
            <h4>Explore</h4>
            <Link to="/">Menu & Specials</Link>
            <Link to="/grains">Our Grains</Link>
            <Link to="/about">About</Link>
            <Link to="/faq">FAQ</Link>
            <Link to="/admin">Admin</Link>
          </div>
          <div className="footer__col">
            <h4>Place an Order</h4>
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              <WhatsAppIcon size={16} /> WhatsApp
            </a>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              <InstagramIcon size={16} /> Instagram DM
            </a>
          </div>
        </div>
        <div className="footer__bottom">
          <span>{content.footer.copyright}</span>
          <span>{content.footer.tagline}</span>
        </div>
      </div>
    </footer>
  );
}

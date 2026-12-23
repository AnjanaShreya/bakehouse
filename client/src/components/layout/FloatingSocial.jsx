import { useSite } from '../../context/SiteContext';
import { InstagramIcon, WhatsAppIcon } from '../common/SocialIcons';
import './FloatingSocial.scss';

export default function FloatingSocial() {
  const { whatsappUrl, instagramUrl } = useSite();

  return (
    <div className="floating-social" aria-label="Quick order links">
      <a
        href={whatsappUrl()}
        target="_blank"
        rel="noreferrer"
        className="floating-social__btn floating-social__btn--wa"
        aria-label="Order on WhatsApp"
        title="Order on WhatsApp"
      >
        <WhatsAppIcon size={20} />
      </a>
      <a
        href={instagramUrl}
        target="_blank"
        rel="noreferrer"
        className="floating-social__btn floating-social__btn--ig"
        aria-label="DM on Instagram"
        title="DM on Instagram"
      >
        <InstagramIcon size={20} />
      </a>
    </div>
  );
}

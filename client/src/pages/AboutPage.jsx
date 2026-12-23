import { Link } from '../context/RouterContext';
import { useSite } from '../context/SiteContext';
import { InstagramIcon, WhatsAppIcon } from '../components/common/SocialIcons';
import '../components/home/Story/Story.scss';

export default function AboutPage() {
  const { content, whatsappUrl, instagramUrl } = useSite();
  const a = content.about;

  return (
    <main className="container page-enter" style={{ paddingBlock: '48px 40px' }}>
      <Link to="/" className="btn-pill btn-pill--outline" style={{ marginBottom: 24 }}>
        ← Back to Menu
      </Link>
      <section className="kitchen" style={{ marginBlock: 0 }}>
        <div className="kitchen__card">
          <span className="eyebrow">{a.eyebrow}</span>
          <h3>{a.title}</h3>
          <p>{a.paragraph1}</p>
          <p>{a.paragraph2}</p>
          <span className="price">{a.note}</span>
        </div>

        <div className="kitchen__card kitchen__card--dark">
          <span className="eyebrow is-light">{a.ctaEyebrow}</span>
          <h3>{a.ctaTitle}</h3>
          <p>{a.ctaText}</p>
          <div className="kitchen__cta">
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noreferrer"
              className="btn-pill btn-pill--light"
            >
              <WhatsAppIcon size={17} /> WhatsApp
            </a>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-pill btn-pill--outline"
              style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}
            >
              <InstagramIcon size={17} /> Insta DM
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}

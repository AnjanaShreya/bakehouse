import { useSite } from '../../../context/SiteContext';
import './Marquee.scss';

export default function Marquee() {
  const { content } = useSite();
  const items = content.marquee?.length ? content.marquee : ['Zero Maida', 'Fresh Bakes'];
  const repeated = [...items, ...items];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee__track">
        {repeated.map((label, idx) => (
          <span key={`${label}-${idx}`} className="marquee__item">
            <span className="marquee__star">✦</span>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

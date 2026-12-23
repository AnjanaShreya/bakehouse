import { Link } from '../context/RouterContext';
import { useSite } from '../context/SiteContext';
import SectionHeading from '../components/common/SectionHeading';
import '../components/home/Story/Story.scss';

export default function GrainsPage() {
  const { content } = useSite();
  const g = content.grains;

  return (
    <main className="container page-enter" style={{ paddingBlock: '48px 40px' }}>
      <Link to="/" className="btn-pill btn-pill--outline" style={{ marginBottom: 24 }}>
        ← Back to Menu
      </Link>
      <section className="grains" style={{ marginBlock: 0 }}>
        <SectionHeading eyebrow={g.eyebrow} title={g.title} text={g.text} />
        <div className="grains__list">
          {(g.items || []).map((item, i) => (
            <div key={i} className="grains__item">
              <span className="grains__num">{item.num}</span>
              <h4>{item.title}</h4>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

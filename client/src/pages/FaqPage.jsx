import { Link } from '../context/RouterContext';
import Faq from '../components/home/Faq';

export default function FaqPage() {
  return (
    <main className="container page-enter" style={{ paddingBlock: '56px 24px' }}>
      <Link to="/" className="btn-pill btn-pill--outline" style={{ marginBottom: 12 }}>
        ← Back to Menu
      </Link>
      <Faq />
    </main>
  );
}

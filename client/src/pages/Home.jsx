import Hero from '../components/home/Hero';
import Marquee from '../components/home/Marquee';
import Menu from '../components/home/Menu';

export default function Home() {
  return (
    <main className="page-enter">
      <Hero />
      <Marquee />
      <Menu />
    </main>
  );
}

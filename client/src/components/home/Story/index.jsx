import { useScrollReveal } from '../../../hooks/useMotion';
import { INSTAGRAM } from '../../../config';
import OrderButton from '../../common/OrderButton';
import SectionHeading from '../../common/SectionHeading';
import './Story.scss';

const GRAINS = [
  {
    num: '01',
    title: 'Whole wheat & sprouted ragi',
    text: 'Stone-ground wheat and calcium-rich ragi bring deep nutty flavor and steady, everyday energy.',
  },
  {
    num: '02',
    title: 'Toasted 4-seed mixes',
    text: 'Pumpkin, sunflower, flax, and sesame seeds roasted slowly in small pans for real crunch.',
  },
  {
    num: '03',
    title: 'No maida, no refined butter',
    text: 'Cold-pressed coconut or groundnut oil paired with homemade nut butters instead of heavy fats.',
  },
  {
    num: '04',
    title: 'Jaggery & 70% dark cacao',
    text: 'Lightly sweetened with organic jaggery and dates so the toasted grain and dark chocolate shine.',
  },
];

export default function Story() {
  const [grainsRef, grainsVisible] = useScrollReveal({ threshold: 0.12 });
  const [kitchenRef, kitchenVisible] = useScrollReveal({ threshold: 0.12 });

  return (
    <div className="container">
      <section
        id="grains"
        ref={grainsRef}
        className={`grains reveal ${grainsVisible ? 'is-visible' : ''}`}
      >
        <SectionHeading
          eyebrow="Ingredient Standards"
          title="What goes into every tin"
          text="We swap refined maida and heavy butter for whole grains, cold-pressed fats, and unrefined sweeteners."
        />
        <div className="grains__list">
          {GRAINS.map((g, i) => (
            <div
              key={g.title}
              className="grains__item"
              style={{ transitionDelay: `${i * 75}ms` }}
            >
              <span className="grains__num">{g.num}</span>
              <h4>{g.title}</h4>
              <p>{g.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="kitchen"
        ref={kitchenRef}
        className={`kitchen reveal ${kitchenVisible ? 'is-visible' : ''}`}
      >
        <div className="kitchen__card">
          <span className="eyebrow">Our Story</span>
          <h3>Baked in our home kitchen</h3>
          <p>
            We started with a simple experiment: brownies, blondies, and cookies our family could enjoy every day without the sugar crash or refined flour. Every order is mixed, baked, and packed fresh in small batches.
          </p>
          <span className="price">Local pickup & neighborhood delivery</span>
        </div>

        <div className="kitchen__card kitchen__card--dark">
          <span className="eyebrow is-light">Order Direct</span>
          <h3>Ready to place an order?</h3>
          <p>Pick your favorites from the menu and drop us a message on WhatsApp or Instagram.</p>
          <div className="kitchen__cta">
            <OrderButton variant="light">Message on WhatsApp →</OrderButton>
            <a href={INSTAGRAM} target="_blank" rel="noreferrer" className="kitchen__link">
              DM on Instagram
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

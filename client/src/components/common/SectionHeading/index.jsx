export default function SectionHeading({ eyebrow, title, text, light = false }) {
  return (
    <div className="section-heading">
      {eyebrow && <span className={`eyebrow ${light ? 'is-light' : ''}`}>{eyebrow}</span>}
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

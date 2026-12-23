import { whatsapp } from '../../../config';

export default function OrderButton({
  children = 'Order on WhatsApp',
  message = "Hi, I'd like to place an order.",
  variant = 'primary',
  className = '',
  ...props
}) {
  return (
    <a
      className={`btn-pill btn-pill--${variant} ${className}`}
      href={whatsapp(message)}
      target="_blank"
      rel="noreferrer"
      {...props}
    >
      {children}
    </a>
  );
}

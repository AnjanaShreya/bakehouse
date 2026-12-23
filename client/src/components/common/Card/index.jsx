import { Panel } from 'rsuite';
export default function Card({ className = '', children }) {
  return <Panel bordered className={`card ${className}`}>{children}</Panel>;
}

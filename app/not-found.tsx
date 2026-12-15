import { local } from "@/lib/site";

export default function NotFound() {
  return <main className="shell statement">
    <span className="section-tag mono">404 / RZY</span>
    <h1 className="manifesto-copy">Page not found</h1>
    <a className="primary" href={local("/")}>Back to the portfolio</a>
  </main>;
}

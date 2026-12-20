// A framed pixel panel with its title sitting on the top border, as in the concept sheet.
export default function Panel({ title, children, className = '' }) {
  return (
    <section className={`panel ${className}`}>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

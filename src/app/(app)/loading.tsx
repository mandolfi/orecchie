/** Mentre la pagina arriva dal server: uno scheletro subito, così il tocco ha una risposta immediata. */
export default function Loading() {
  return (
    <div aria-busy="true" className="animate-pulse">
      <div className="h-9 w-56 rounded-lg bg-sunken" />
      <div className="mt-3 h-4 w-72 max-w-full rounded bg-sunken" />
      <div className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="aspect-[2/3] rounded-[3px] bg-sunken" />
        ))}
      </div>
    </div>
  );
}

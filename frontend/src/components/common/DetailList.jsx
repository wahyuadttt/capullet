/** Daftar label–nilai (detail pesanan, detail kegiatan). rows: [[label, value], ...] */
export default function DetailList({ rows }) {
  return (
    <div className="mb-3 flex flex-col gap-2">
      {rows
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 text-xs">
            <span className="shrink-0 text-muted">{label}</span>
            <span className="text-right">{value}</span>
          </div>
        ))}
    </div>
  );
}

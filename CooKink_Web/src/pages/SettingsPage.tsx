export default function SettingsPage() {
  return (
    <div className="rounded-[20px] border border-line bg-surface p-6 shadow-app">
      <h2>Quản lý dữ liệu</h2>
      <p className="mt-1 text-muted">Xoá dữ liệu, quản lý riêng tư.</p>
      <div className="mt-4 grid gap-3">
        <div className="flex items-center justify-between rounded-[18px] border border-white/70 bg-glass p-4 text-[16px] font-semibold text-ink shadow-[0_20px_45px_rgba(28,40,70,0.12)] backdrop-blur transition hover:-translate-y-0.5 hover:shadow-app">
          <span>Xóa toàn bộ dữ liệu</span>
          <span className="text-[20px] text-muted">›</span>
        </div>
        <div className="flex items-center justify-between rounded-[18px] border border-white/70 bg-glass p-4 text-[16px] font-semibold text-ink shadow-[0_20px_45px_rgba(28,40,70,0.12)] backdrop-blur transition hover:-translate-y-0.5 hover:shadow-app">
          <span>Tự động xóa sau 60 ngày</span>
          <span className="text-[20px] text-muted">⏻</span>
        </div>
      </div>
    </div>
  );
}

export type AdminSection =
  | "employees"
  | "qr"
  | "diagnostics"
  | "logs"
  | "export"
  | "backup"
  | "settings";

const sections: Array<{ id: AdminSection; label: string }> = [
  { id: "employees", label: "従業員管理" },
  { id: "qr", label: "QRコード印刷" },
  { id: "diagnostics", label: "QR診断" },
  { id: "logs", label: "打刻履歴" },
  { id: "export", label: "CSV出力" },
  { id: "backup", label: "バックアップ" },
  { id: "settings", label: "設定" },
];

interface AdminLayoutProps {
  activeSection: AdminSection;
  onSectionChange: (section: AdminSection) => void;
  onClose: () => void;
  children: React.ReactNode;
}

export function AdminLayout({
  activeSection,
  onSectionChange,
  onClose,
  children,
}: AdminLayoutProps) {
  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <div>
          <p className="eyebrow">管理画面</p>
          <h1>QR打刻Box</h1>
        </div>
        <nav className="admin-nav" aria-label="管理メニュー">
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              className={activeSection === section.id ? "is-active" : ""}
              onClick={() => onSectionChange(section.id)}
            >
              {section.label}
            </button>
          ))}
        </nav>
        <button className="secondary-button" type="button" onClick={onClose}>
          打刻画面へ戻る
        </button>
      </aside>
      <section className="admin-content">{children}</section>
    </main>
  );
}

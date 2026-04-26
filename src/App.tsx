import { useEffect, useState } from "react";
import { AdminPage } from "./routes/AdminPage";
import { PunchPage } from "./routes/PunchPage";
import {
  getSettings,
  initializeDatabase,
  type AppSettings,
} from "./services/tauriApi";

type Screen = "punch" | "admin";

export default function App() {
  const [screen, setScreen] = useState<Screen>("punch");
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function boot() {
      try {
        await initializeDatabase();
        setSettings(await getSettings());
      } catch (bootError) {
        setError(bootError instanceof Error ? bootError.message : String(bootError));
      }
    }

    void boot();
  }, []);

  if (error) {
    return (
      <main className="boot-screen">
        <section className="gate-card">
          <p className="eyebrow">起動エラー</p>
          <h1>アプリを起動できません</h1>
          <p className="form-error">{error}</p>
        </section>
      </main>
    );
  }

  if (!settings) {
    return (
      <main className="boot-screen">
        <section className="gate-card">
          <p className="eyebrow">QR打刻Box</p>
          <h1>起動中...</h1>
          <p className="muted">SQLiteデータベースを確認しています。</p>
        </section>
      </main>
    );
  }

  if (screen === "admin") {
    return (
      <AdminPage
        settings={settings}
        onSettingsChange={setSettings}
        onClose={() => setScreen("punch")}
      />
    );
  }

  return (
    <PunchPage
      settings={settings}
      onSettingsChange={setSettings}
      onOpenAdmin={() => setScreen("admin")}
    />
  );
}

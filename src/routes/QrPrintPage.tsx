import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { listEmployees, type Employee } from "../services/tauriApi";

export function QrPrintPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    listEmployees(false).then(setEmployees).catch((loadError) => setError(String(loadError)));
  }, []);

  return (
    <div className="page-stack">
      <header className="section-header no-print">
        <div>
          <p className="eyebrow">QRコード印刷</p>
          <h2>従業員番号・従業員名入りQRカード</h2>
        </div>
        <button className="primary-button" type="button" onClick={() => window.print()}>
          印刷
        </button>
      </header>

      {error && <p className="form-error no-print">{error}</p>}

      <section className="qr-print-grid">
        {employees.map((employee) => (
          <article className="qr-card" key={employee.id}>
            <h3>{employee.name}</h3>
            <p>{employee.employeeCode || "番号なし"}</p>
            <QRCodeSVG value={employee.qrToken} size={156} includeMargin />
            <small className="qr-payload-preview">{employee.qrToken}</small>
          </article>
        ))}
      </section>
    </div>
  );
}

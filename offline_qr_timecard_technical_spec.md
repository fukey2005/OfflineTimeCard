# 完全オフラインQR打刻ソフト 技術説明書

作成日: 2026-04-26  
想定プロダクト名: QR打刻Box / Offline QR Time Card  
対象: 店舗・工場・倉庫・イベント現場・小規模事業所向けの完全オフライン打刻ソフト

---

## 1. このアプリの目的

本アプリは、現場PCに接続したQRコードスキャナを使い、従業員ごとのQRコードを読み取ることで、出勤・退勤・休憩開始・休憩終了を記録する完全オフライン型の打刻ソフトです。

インターネット接続、クラウド同期、ログイン、本人確認、顔写真表示、スマホアプリは不要です。

目的は、既存の紙タイムカードやExcel管理を、より軽く、安く、簡単に置き換えることです。

---

## 2. コンセプト

### 2.1 一言で表すと

> 打刻種別を選んで、QRをかざすだけ。  
> ネット不要・本人確認なし・完全オフラインの軽量打刻ソフト。

### 2.2 解決したい課題

小規模な現場では、以下のような問題があります。

- 紙のタイムカード管理が面倒
- Excelへの転記が面倒
- 勤怠SaaSは高機能すぎて重い
- ネット環境が不安定
- スタッフにログイン操作をさせたくない
- 月額費用を避けたい
- 端末1台だけで現場の打刻を完結させたい

本アプリは、これらを解決するために、機能を極限まで絞ります。

---

## 3. 基本思想

### 3.1 優先するもの

本アプリで最優先するものは以下です。

1. 軽量であること
2. 完全オフラインで動作すること
3. 現場スタッフが迷わないこと
4. PCとQRスキャナだけで使えること
5. データがローカルに残ること
6. 月末にCSVで取り出せること

### 3.2 優先しないもの

以下は初期実装では対象外です。

- 顔写真表示
- PIN認証
- 生体認証
- スマホアプリ連携
- クラウド同期
- 複数拠点同期
- GPS打刻
- 給与計算
- シフト管理
- 有給管理
- 労務アラート
- 不正打刻の厳密な防止

本アプリは「勤怠管理システム」ではなく、「出退勤・休憩の打刻記録ソフト」として設計します。

---

## 4. 想定利用シーン

### 4.1 現場構成

現場には以下を設置します。

- Windows PC または macOS PC
- USB接続のQRコードスキャナ
- 本アプリ
- 従業員ごとのQRコードカード

### 4.2 打刻フロー

従業員は、画面上で打刻種別を選択し、自分のQRコードをQRスキャナにかざします。

```text
1. 画面で「出勤」「退勤」「休憩開始」「休憩終了」のいずれかを選ぶ
2. QRコードをスキャナにかざす
3. アプリがQR文字列を読み取る
4. 従業員を特定する
5. 選択中の打刻種別で現在時刻を保存する
6. 成功メッセージを表示する
```

---

## 5. アプリの範囲

### 5.1 実装する機能

#### 打刻画面

- 出勤ボタン
- 退勤ボタン
- 休憩開始ボタン
- 休憩終了ボタン
- QRスキャン入力
- 打刻成功表示
- 打刻エラー表示
- 現在選択中の打刻種別表示
- 10秒以内の同一従業員連続打刻の上書き

#### 管理画面

- 従業員登録
- 従業員編集
- 従業員無効化
- QRコード発行
- 従業員番号・従業員名変更時のQR内容更新
- QRコード印刷用PDF出力
- 打刻履歴一覧
- 打刻履歴のCSV出力
- DBバックアップ
- DB復元
- 基本設定

#### 設定

- 事業所名
- 日付切り替え時刻
- 連続打刻上書き秒数
- CSV文字コード
- 最後に選択した打刻種別の保持

### 5.2 実装しない機能

- クラウドログイン
- スタッフ個別ログイン
- 顔写真管理
- 給与計算
- 法定労働時間の判定
- 有給管理
- 複雑な承認フロー
- 外部SaaSとのAPI連携
- 多拠点リアルタイム同期

---

## 6. 推奨技術スタック

### 6.1 推奨構成

初期実装では、以下の構成を推奨します。

```text
Tauri
+ React
+ TypeScript
+ SQLite
```

### 6.2 採用理由

#### Tauri

- Electronより軽量
- デスクトップアプリとして配布しやすい
- Windows / macOS 両対応が可能
- ローカルファイル・SQLiteとの相性が良い
- アプリサイズを小さくしやすい

#### React + TypeScript

- UI開発がしやすい
- 状態管理が分かりやすい
- 開発者が多く、引き継ぎしやすい
- QRスキャナ入力をキーボード入力として扱いやすい

#### SQLite

- 完全オフラインに適している
- 単一ファイルで管理できる
- バックアップが簡単
- 小規模勤怠データなら十分高速
- サーバー不要

## 6.3 React利用時の注意点

本設計ではReactを使用しますが、これはWebサービスとしてReactアプリを公開するという意味ではありません。

Reactはあくまで、Tauriアプリ内で表示するUIを構築するために使用します。

### 開発時

開発中は、Viteなどの開発サーバーを使うため、一時的にlocalhostが起動します。

例:

```text
http://localhost:1420
```

これは、ホットリロードや開発効率向上のための仕組みです。

開発者が画面を修正した際に即座に反映するために使うものであり、現場利用時に必要なものではありません。

### 本番配布時

本番配布時は、Reactアプリを静的ファイルとしてビルドします。

```text
dist/
├── index.html
├── assets/
│   ├── index-xxxxx.js
│   └── index-xxxxx.css
```

Tauriは、このビルド済みの静的ファイルをデスクトップアプリ内に同梱します。

そのため、現場PCでアプリを使うときは、以下だけで動作します。

```text
アプリを起動
↓
同梱されたindex.html / JavaScript / CSSをTauriのWebViewで表示
↓
SQLiteへローカル保存
```

### 重要な結論

本番利用時に以下は不要です。

- localhostサーバー
- Node.js
- npm
- Vite開発サーバー
- ブラウザでのURLアクセス
- インターネット接続

現場では、通常のデスクトップアプリとして起動するだけで使えます。

```text
QR打刻Box.exe
```

または

```text
QR打刻Box.app
```

を起動すれば、アプリ画面が表示されます。

### Tauri設定の考え方

Tauriでは、開発時と本番時でフロントエンドの読み込み元が分かれます。

概念例:

```json
{
  "build": {
    "beforeDevCommand": "npm run dev",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "npm run build",
    "frontendDist": "../dist"
  }
}
```

各項目の意味は以下です。

| 項目 | 用途 |
|---|---|
| beforeDevCommand | 開発時にReact/Viteの開発サーバーを起動する |
| devUrl | 開発中に読み込むlocalhost URL |
| beforeBuildCommand | 本番ビルド前にReactを静的ファイル化する |
| frontendDist | 本番アプリに同梱する静的ファイルの場所 |

つまり、localhostを使うのは開発中だけです。

本番では `frontendDist` にあるビルド済みファイルをTauriアプリに含めます。

### React単体で作る場合との違い

React単体のWebアプリとして作る場合は、ローカルサーバーやWebサーバーが必要になります。

しかし本アプリは、React単体のWebアプリではありません。

正しい理解は以下です。

```text
React
= UIを作るための技術

Tauri
= React UIを内包して、デスクトップアプリとして配布するための技術

SQLite
= 完全ローカルにデータを保存するためのDB
```

したがって、本設計は完全オフラインのデスクトップアプリとして成立します。

---


---

## 7. 代替技術スタック

### 7.1 Electron + React + SQLite

実装速度を最優先する場合はElectronでも問題ありません。

ただし、アプリサイズが大きくなりやすく、軽量性ではTauriに劣ります。

### 7.2 .NET / C# + SQLite

Windows専用の業務ソフトとして作る場合は有力です。

Windows現場に強く、業務ソフトらしい安定感があります。

### 7.3 SwiftUI + SQLite

macOS / iPadOSに寄せるなら可能です。

ただし、勤怠端末としてはWindows需要が大きいため、最初からSwiftUI専用にするのは推奨しません。

---

## 8. 全体アーキテクチャ

### 8.1 構成図

```text
従業員QRコード
    ↓
USB QRコードスキャナ
    ↓
PCのキーボード入力として読み取り
    ↓
Tauriアプリ
    ↓
React UI
    ↓
打刻処理ロジック
    ↓
SQLite
    ↓
CSV出力 / DBバックアップ
```

### 8.2 データ保存方針

すべてのデータはローカルPC内に保存します。

```text
attendance.db
```

というSQLiteファイルに、従業員情報・打刻ログ・設定を保存します。

---

## 9. QRコードスキャナの扱い

### 9.1 基本方針

多くのUSB QRコードスキャナは、PCから見るとキーボードとして動作します。

そのため、QRコードを読み取ると、QR内の文字列が一気に入力され、最後にEnterが送信されます。

例:

```text
QRコード内容: EMPLOYEE_CODE=A001;EMPLOYEE_NAME=山田 太郎
読み取り結果: EMPLOYEE_CODE=A001;EMPLOYEE_NAME=山田 太郎 + Enter
```

### 9.2 アプリ側の実装

アプリは、打刻画面に見えない入力欄、またはフォーカスされた入力欄を持ち、QRスキャナからの入力を受け取ります。

```text
1. 入力欄にフォーカスを固定する
2. QRスキャナから文字列が入力される
3. Enterで読み取り完了とみなす
4. 入力文字列をQR内容として処理する
5. 入力欄を空に戻す
```

### 9.3 注意点

- 手入力でも同じ処理が走る
- スキャナが二重読み取りする場合がある
- Enterが送信されない機種もある
- スキャナの末尾キー設定をEnterにしておくと安定する
- 一部スキャナでは文字そのものではなく、10進数の文字コード列を出力する場合がある
- 例: `EMPLOYEE_CODE=24A4111151;EMPLOYEE_NAME=吹谷 天優` が `069077080...` のような数値列として入力される
- 本アプリは、ASCII 3桁 + Shift_JIS 5桁の10進数コード列として読み込まれた場合、QR内容へデコードしてから照合する

---

## 10. 画面設計

## 10.1 打刻画面

現場スタッフが使うメイン画面です。

### 表示要素

- 現在時刻
- 事業所名
- 打刻種別ボタン
  - 出勤
  - 退勤
  - 休憩開始
  - 休憩終了
- 現在選択中の打刻種別
- QRスキャン待機メッセージ
- 打刻結果表示
- 管理画面への導線

### 画面例

```text
────────────────────────────

株式会社サンプル 店舗A

現在時刻
2026-04-26 09:00:12

打刻種別を選択してください

[ 出勤 ] [ 退勤 ]

[ 休憩開始 ] [ 休憩終了 ]

現在選択中: 出勤

QRコードをかざしてください

────────────────────────────
```

### 成功時表示

```text
山田 太郎

出勤
09:00:12

記録しました
```

### 10秒以内上書き時表示

```text
山田 太郎

出勤
09:00:08

直前の打刻を更新しました
```

### エラー時表示

```text
未登録のQRコードです
```

---

## 10.2 管理画面

管理者が従業員や打刻データを扱う画面です。

### 主なメニュー

```text
従業員管理
QRコード印刷
打刻履歴
CSV出力
バックアップ
設定
```

---

## 11. 打刻種別

DB内部では英語キーで保存し、画面表示では日本語に変換します。

| DB値 | 表示名 | 意味 |
|---|---|---|
| clock_in | 出勤 | 勤務開始 |
| clock_out | 退勤 | 勤務終了 |
| break_start | 休憩開始 | 休憩に入る |
| break_end | 休憩終了 | 休憩から戻る |

DBに日本語文字列を直接保存しない理由は、将来的に表示名を変更してもDBに影響を出さないためです。

---

## 12. データベース設計

### 12.1 DBファイル名

```text
attendance.db
```

### 12.2 テーブル一覧

```text
employees   従業員情報
punches     打刻ログ
settings    アプリ設定
```

初期実装ではこの3テーブルだけで十分です。

---

# 13. employees テーブル

## 13.1 役割

従業員情報とQRコード文字列を紐づけるテーブルです。

QRスキャン時には、このテーブルから該当従業員を検索します。

## 13.2 DDL

```sql
CREATE TABLE employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,

  name TEXT NOT NULL,

  employee_code TEXT NOT NULL,
  qr_token TEXT NOT NULL UNIQUE,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL
);
```

## 13.3 カラム詳細

| カラム名 | 型 | 必須 | 説明 |
|---|---|---|---|
| id | INTEGER | 必須 | 内部ID |
| name | TEXT | 必須 | 従業員名 |
| employee_code | TEXT | 必須 | 従業員番号 |
| qr_token | TEXT | 必須 | QRコードに埋め込む従業員番号・従業員名の文字列 |
| is_active | INTEGER | 必須 | 有効/無効フラグ |
| created_at_ms | INTEGER | 必須 | 作成日時 |
| updated_at_ms | INTEGER | 必須 | 更新日時 |

## 13.4 qr_tokenについて

QRコードに入れる文字列です。本仕様では性善説の運用を前提とし、QRコード内に従業員番号と従業員名を直接含めます。

形式:

```text
EMPLOYEE_CODE={従業員番号};EMPLOYEE_NAME={従業員名}
```

例:

```text
EMPLOYEE_CODE=A001;EMPLOYEE_NAME=山田 太郎
```

従業員番号または従業員名を登録・編集した場合は、`qr_token` も同じ内容で更新します。

注意点:

- QRを読み取るだけで従業員番号と従業員名が見える
- QRコードの貸し借りや代理打刻は技術的には防げない
- 従業員名・従業員番号を変更した後はQRカードを再印刷する
- 旧QRカードは、変更前の氏名・番号のため一致しなくなる

## 13.5 is_activeについて

従業員を削除すると、過去の打刻ログとの関係が壊れる可能性があります。

そのため、退職者や使用停止者は削除ではなく無効化します。

```text
1 = 有効
0 = 無効
```

---

# 14. punches テーブル

## 14.1 役割

出勤・退勤・休憩開始・休憩終了の打刻ログを保存するテーブルです。

本アプリの中心になるテーブルです。

## 14.2 DDL

```sql
CREATE TABLE punches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,

  employee_id INTEGER NOT NULL,

  type TEXT NOT NULL,

  punched_at_ms INTEGER NOT NULL,

  work_date TEXT NOT NULL,

  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL,

  FOREIGN KEY (employee_id) REFERENCES employees(id)
);
```

## 14.3 カラム詳細

| カラム名 | 型 | 必須 | 説明 |
|---|---|---|---|
| id | INTEGER | 必須 | 打刻ログID |
| employee_id | INTEGER | 必須 | 従業員ID |
| type | TEXT | 必須 | 打刻種別 |
| punched_at_ms | INTEGER | 必須 | 打刻日時 |
| work_date | TEXT | 必須 | 勤務日 |
| created_at_ms | INTEGER | 必須 | 作成日時 |
| updated_at_ms | INTEGER | 必須 | 更新日時 |

## 14.4 employee_id

`employees.id` を参照します。

```text
employees.id = 1
↓
punches.employee_id = 1
```

## 14.5 punched_at_ms

実際の打刻日時です。

Unix timeのミリ秒で保存します。

例:

```text
1777165200000
```

文字列ではなく数値で保存することで、比較・並び替え・範囲検索が簡単になります。

## 14.6 work_date

勤務日です。

通常は打刻した日付ですが、日付切り替え時刻を設定する場合に重要です。

例:

日付切り替え時刻が朝5時の場合、

```text
2026-04-27 02:00 に退勤
```

しても、勤務日は前日扱いにできます。

```text
work_date = 2026-04-26
```

---

# 15. settings テーブル

## 15.1 役割

アプリ全体の設定を保存します。

## 15.2 DDL

```sql
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at_ms INTEGER NOT NULL
);
```

## 15.3 カラム詳細

| カラム名 | 型 | 必須 | 説明 |
|---|---|---|---|
| key | TEXT | 必須 | 設定キー |
| value | TEXT | 必須 | 設定値 |
| updated_at_ms | INTEGER | 必須 | 更新日時 |

## 15.4 設定例

| key | value | 説明 |
|---|---|---|
| company_name | 株式会社サンプル | 事業所名 |
| day_boundary_hour | 5 | 日付切り替え時刻 |
| duplicate_window_sec | 10 | 連続打刻上書き秒数 |
| default_export_encoding | utf-8-sig | CSV文字コード |
| last_selected_type | clock_in | 最後に選択した打刻種別 |

---

# 16. インデックス設計

## 16.1 推奨インデックス

```sql
CREATE INDEX idx_employees_qr_token
ON employees(qr_token);
```

```sql
CREATE INDEX idx_punches_employee_id
ON punches(employee_id);
```

```sql
CREATE INDEX idx_punches_work_date
ON punches(work_date);
```

```sql
CREATE INDEX idx_punches_employee_date
ON punches(employee_id, work_date);
```

```sql
CREATE INDEX idx_punches_punched_at
ON punches(punched_at_ms);
```

## 16.2 理由

QRスキャン時は `qr_token` で従業員検索を行います。

打刻履歴一覧やCSV出力では、`employee_id`、`work_date`、`punched_at_ms` を使って検索・並び替えを行います。

---

# 17. 初期化SQL

アプリ初回起動時に、以下のSQLを実行してDBを作成します。

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,

  name TEXT NOT NULL,

  employee_code TEXT NOT NULL,
  qr_token TEXT NOT NULL UNIQUE,

  is_active INTEGER NOT NULL DEFAULT 1,

  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS punches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,

  employee_id INTEGER NOT NULL,

  type TEXT NOT NULL,

  punched_at_ms INTEGER NOT NULL,

  work_date TEXT NOT NULL,

  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL,

  FOREIGN KEY (employee_id) REFERENCES employees(id)
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at_ms INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_employees_qr_token
ON employees(qr_token);

CREATE INDEX IF NOT EXISTS idx_punches_employee_id
ON punches(employee_id);

CREATE INDEX IF NOT EXISTS idx_punches_work_date
ON punches(work_date);

CREATE INDEX IF NOT EXISTS idx_punches_employee_date
ON punches(employee_id, work_date);

CREATE INDEX IF NOT EXISTS idx_punches_punched_at
ON punches(punched_at_ms);
```

---

# 18. 打刻処理仕様

## 18.1 基本ルール

打刻は、画面で選択されている打刻種別を使って記録します。

アプリ側で出勤・退勤を自動判定しません。

```text
選択中の種別 = 出勤
QRスキャン = 山田太郎
↓
山田太郎の出勤として記録
```

## 18.2 打刻処理フロー

```text
1. 現在選択中の打刻種別を取得する
2. QRスキャナからQR内容を受け取る
3. employeesからQR内容、またはQR内容内の従業員番号・従業員名に一致する従業員を探す
4. 従業員が存在しない場合はエラー表示
5. 従業員が無効の場合はエラー表示
6. 現在時刻を取得する
7. 勤務日を計算する
8. 同じ従業員の最新打刻を取得する
9. 最新打刻が10秒以内ならUPDATEする
10. 10秒を超えていればINSERTする
11. 成功メッセージを表示する
```

---

# 19. 10秒以内の連続打刻ルール

## 19.1 仕様

同じ従業員が10秒以内に連続して打刻した場合、新しい打刻レコードを作らず、直前の打刻を更新します。

これは、以下の問題を防ぐためです。

- QRスキャナの二重読み取り
- スタッフの押し間違い
- 誤ってすぐ再スキャンしたケース

## 19.2 例1: 二重スキャン

```text
09:00:01 出勤
09:00:03 出勤
```

DBには以下の1件だけ残します。

```text
09:00:03 出勤
```

## 19.3 例2: 押し間違い修正

```text
09:00:01 退勤
09:00:08 出勤
```

10秒以内なので、最後の出勤を正とします。

```text
09:00:08 出勤
```

## 19.4 例3: 10秒超過

```text
09:00:01 出勤
09:00:15 休憩開始
```

10秒を超えているため、2件の打刻として保存します。

```text
09:00:01 出勤
09:00:15 休憩開始
```

## 19.5 SQL

最新打刻取得:

```sql
SELECT *
FROM punches
WHERE employee_id = ?
ORDER BY punched_at_ms DESC
LIMIT 1;
```

10秒以内の場合:

```sql
UPDATE punches
SET
  type = ?,
  punched_at_ms = ?,
  work_date = ?,
  updated_at_ms = ?
WHERE id = ?;
```

10秒超過の場合:

```sql
INSERT INTO punches (
  employee_id,
  type,
  punched_at_ms,
  work_date,
  created_at_ms,
  updated_at_ms
) VALUES (?, ?, ?, ?, ?, ?);
```

---

# 20. TypeScript疑似コード

```ts
type PunchType = "clock_in" | "clock_out" | "break_start" | "break_end";

async function handleQrScanned(qrToken: string, selectedType: PunchType) {
  const nowMs = Date.now();

  const employee = await db.findEmployeeByQrToken(qrToken);

  if (!employee) {
    showError("未登録のQRコードです");
    return;
  }

  if (!employee.isActive) {
    showError("この従業員は無効化されています");
    return;
  }

  const duplicateWindowSec = await settings.getNumber("duplicate_window_sec", 10);
  const workDate = calculateWorkDate(nowMs);

  const latestPunch = await db.findLatestPunchByEmployeeId(employee.id);

  if (latestPunch) {
    const diffSec = (nowMs - latestPunch.punchedAtMs) / 1000;

    if (diffSec <= duplicateWindowSec) {
      await db.updatePunch(latestPunch.id, {
        type: selectedType,
        punchedAtMs: nowMs,
        workDate,
        updatedAtMs: nowMs,
      });

      showSuccess({
        employeeName: employee.name,
        type: selectedType,
        punchedAtMs: nowMs,
        message: "直前の打刻を更新しました",
      });

      return;
    }
  }

  await db.createPunch({
    employeeId: employee.id,
    type: selectedType,
    punchedAtMs: nowMs,
    workDate,
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
  });

  showSuccess({
    employeeName: employee.name,
    type: selectedType,
    punchedAtMs: nowMs,
    message: "記録しました",
  });
}
```

---

# 21. 勤務日計算

## 21.1 基本

`work_date` は打刻日時から計算します。

通常は、その日の年月日です。

```text
2026-04-26 09:00
↓
work_date = 2026-04-26
```

## 21.2 日付切り替え時刻

設定 `day_boundary_hour` が `5` の場合、午前5時より前の打刻は前日扱いにします。

```text
2026-04-27 04:30
↓
work_date = 2026-04-26
```

## 21.3 TypeScript疑似コード

```ts
function calculateWorkDate(nowMs: number): string {
  const boundaryHour = settings.getNumber("day_boundary_hour", 0);

  const date = new Date(nowMs);

  if (date.getHours() < boundaryHour) {
    date.setDate(date.getDate() - 1);
  }

  return formatDate(date); // YYYY-MM-DD
}
```

---

# 22. 従業員登録仕様

## 22.1 登録項目

従業員登録では以下を入力します。

- 従業員名
- 従業員番号

従業員番号と従業員名から、QRコード内容を自動生成します。

## 22.2 QR内容生成ルール

例:

```text
EMPLOYEE_CODE=A001;EMPLOYEE_NAME=山田 太郎
```

構成:

```text
EMPLOYEE_CODE= + employee_code + ;EMPLOYEE_NAME= + name
```

### 注意点

従業員番号は必須です。

同じ従業員番号が既に存在しないか確認します。

```sql
SELECT id
FROM employees
WHERE employee_code = ?;
```

存在する場合は登録・更新をエラーにします。

従業員名または従業員番号を編集した場合、QR内容も再生成します。

---

# 23. QRコード生成仕様

## 23.1 QRコードの内容

QRコードには従業員番号と従業員名を直接含む `qr_token` を入れます。

例:

```text
EMPLOYEE_CODE=A001;EMPLOYEE_NAME=山田 太郎
```

## 23.2 QRコード印刷

管理画面から、従業員ごとのQRコードを印刷できるようにします。

印刷用PDFには以下を表示します。

- 従業員名
- 従業員番号
- QRコード

### 印刷例

```text
山田 太郎
A001

[ QRコード ]
```

## 23.3 QRコード更新

従業員名または従業員番号を変更した場合は、QR内容を更新します。

更新後、変更前の古いQRコードは使えなくなります。

処理:

```text
1. 現在の従業員番号・従業員名からqr_tokenを生成
2. employees.qr_tokenを更新
3. 新しいQRコードを印刷
```

---

# 24. CSV出力仕様

## 24.1 初期実装の方針

初期実装では、集計済みCSVではなく、生ログCSVを出力します。

理由:

- 実装が軽い
- 打刻ソフトとして責任範囲が明確
- 後からExcelや給与ソフトで加工しやすい
- 勤怠計算の法的解釈を避けられる

## 24.2 出力項目

```csv
従業員番号,従業員名,勤務日,種別,打刻日時
```

例:

```csv
従業員番号,従業員名,勤務日,種別,打刻日時
A001,山田 太郎,2026-04-26,出勤,2026-04-26 09:00:12
A001,山田 太郎,2026-04-26,休憩開始,2026-04-26 12:00:03
A001,山田 太郎,2026-04-26,休憩終了,2026-04-26 13:00:01
A001,山田 太郎,2026-04-26,退勤,2026-04-26 18:30:44
```

## 24.3 CSV出力SQL

```sql
SELECT
  employees.employee_code,
  employees.name,
  punches.work_date,
  punches.type,
  punches.punched_at_ms
FROM punches
JOIN employees ON employees.id = punches.employee_id
WHERE punches.work_date BETWEEN ? AND ?
ORDER BY punches.work_date ASC, employees.id ASC, punches.punched_at_ms ASC;
```

## 24.4 文字コード

Excelで開くことを考え、初期値は以下を推奨します。

```text
utf-8-sig
```

BOM付きUTF-8にすることで、Excelで文字化けしにくくなります。

---

# 25. バックアップ仕様

## 25.1 基本方針

SQLiteのDBファイルをコピーするだけでバックアップできます。

バックアップファイル名例:

```text
attendance_backup_2026-04-26_120000.db
```

## 25.2 バックアップ対象

```text
attendance.db
```

のみです。

## 25.3 バックアップ操作

管理画面から、任意の保存先を選び、DBファイルをコピーします。

```text
1. 管理画面を開く
2. バックアップを押す
3. 保存先を選ぶ
4. attendance.dbをコピーする
```

## 25.4 自動バックアップ

初期実装では手動バックアップだけでも十分です。

余裕があれば、アプリ終了時や日次で自動バックアップを作成します。

例:

```text
backups/
├── attendance_backup_2026-04-26.db
├── attendance_backup_2026-04-27.db
└── attendance_backup_2026-04-28.db
```

---

# 26. エラー設計

## 26.1 未登録QR

条件:

```text
qr_tokenに一致するemployeesが存在しない
```

表示:

```text
未登録のQRコードです
```

## 26.2 無効化された従業員

条件:

```text
employees.is_active = 0
```

表示:

```text
この従業員は無効化されています
```

## 26.3 打刻種別未選択

条件:

```text
selectedTypeがnull
```

表示:

```text
先に打刻種別を選択してください
```

## 26.4 DB書き込み失敗

表示:

```text
打刻の保存に失敗しました
管理者に確認してください
```

## 26.5 スキャナ入力異常

表示:

```text
QRコードを読み取れませんでした
もう一度かざしてください
```

---

# 27. 状態管理

## 27.1 selectedPunchType

現在選択中の打刻種別です。

```ts
type SelectedPunchType =
  | "clock_in"
  | "clock_out"
  | "break_start"
  | "break_end"
  | null;
```

## 27.2 初期値

設定 `last_selected_type` があれば、それを初期値にします。

なければ `clock_in` を初期値にします。

## 27.3 スキャン後の挙動

選択中の打刻種別は、スキャン後も維持します。

理由:

朝の出勤ラッシュなどで、複数人が連続して出勤打刻するためです。

```text
出勤を選択
↓
AさんがQRスキャン
↓
BさんがQRスキャン
↓
CさんがQRスキャン
```

この操作を可能にします。

---

# 28. ディレクトリ構成案

Tauri + React + TypeScript の場合の例です。

```text
offline-qr-timecard/
├── package.json
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── routes/
│   │   ├── PunchPage.tsx
│   │   ├── AdminPage.tsx
│   │   ├── EmployeesPage.tsx
│   │   ├── PunchLogsPage.tsx
│   │   ├── ExportPage.tsx
│   │   └── SettingsPage.tsx
│   ├── components/
│   │   ├── PunchTypeButton.tsx
│   │   ├── QrInput.tsx
│   │   ├── ResultToast.tsx
│   │   └── AdminLayout.tsx
│   ├── domain/
│   │   ├── punchTypes.ts
│   │   ├── calculateWorkDate.ts
│   │   ├── qrToken.ts
│   │   └── formatDate.ts
│   ├── db/
│   │   ├── schema.sql
│   │   ├── employeesRepository.ts
│   │   ├── punchesRepository.ts
│   │   └── settingsRepository.ts
│   └── services/
│       ├── punchService.ts
│       ├── csvExportService.ts
│       ├── backupService.ts
│       └── qrCodeService.ts
├── src-tauri/
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   └── src/
│       └── main.rs
└── docs/
    └── technical-spec.md
```

---

# 29. 主要モジュールの責務

## 29.1 PunchPage

現場スタッフが使う打刻画面です。

責務:

- 打刻種別の選択
- QRスキャナ入力の受け取り
- 打刻結果表示
- エラー表示

## 29.2 punchService

打刻処理の中心です。

責務:

- QR内容から従業員検索
- 打刻種別の検証
- 10秒以内上書き判定
- INSERT / UPDATEの判断
- 成功・失敗結果の返却

## 29.3 employeesRepository

従業員DB操作を担当します。

責務:

- 従業員作成
- 従業員更新
- 従業員無効化
- QR内容検索
- QR内容更新

## 29.4 punchesRepository

打刻DB操作を担当します。

責務:

- 打刻作成
- 打刻更新
- 最新打刻取得
- 打刻履歴取得
- CSV出力用データ取得

## 29.5 settingsRepository

設定DB操作を担当します。

責務:

- 設定取得
- 設定保存
- 初期設定作成

## 29.6 csvExportService

CSV出力を担当します。

責務:

- 期間指定で打刻データ取得
- DB値を表示名に変換
- CSV文字列生成
- ファイル保存

## 29.7 backupService

DBバックアップを担当します。

責務:

- DBファイルコピー
- バックアップファイル名生成
- 復元処理

---

# 30. 管理画面の機能詳細

## 30.1 従業員管理

### 一覧表示

表示項目:

- 従業員番号
- 従業員名
- 有効/無効
- QR更新ボタン
- 編集ボタン
- 無効化ボタン

### 新規登録

入力項目:

- 従業員名
- 従業員番号

登録時に従業員番号・従業員名からQR内容を自動生成します。

### 編集

編集可能項目:

- 従業員名
- 従業員番号
- 有効/無効

### 削除について

物理削除は基本的に行いません。

退職者は `is_active = 0` にします。

---

## 30.2 QRコード印刷

### 目的

従業員ごとのQRカードを印刷するための機能です。

### 出力形式

- PDF
- またはブラウザ印刷用HTML

初期実装ではHTML印刷でも問題ありません。

### 表示項目

- 従業員名
- 従業員番号
- QRコード

---

## 30.3 打刻履歴

### 表示項目

- 打刻日時
- 勤務日
- 従業員番号
- 従業員名
- 種別

### フィルター

- 日付範囲
- 従業員
- 打刻種別

初期実装では日付範囲のみでも十分です。

---

## 30.4 CSV出力

### 入力項目

- 開始日
- 終了日
- 出力先

### 出力内容

期間内の全打刻ログを生ログで出力します。

---

## 30.5 設定

### 設定項目

- 事業所名
- 日付切り替え時刻
- 連続打刻上書き秒数
- CSV文字コード
- 最後に選択した打刻種別を保持するか

---

# 31. 実装手順

## 31.1 Phase 1: プロジェクト作成

```bash
npm create tauri-app@latest
```

推奨選択:

```text
Frontend: React
Language: TypeScript
Package manager: npm
```

## 31.2 Phase 2: SQLite導入

SQLiteを扱うためのTauriプラグイン、またはRust側でSQLite接続を用意します。

実装方針は2通りあります。

### 方針A: Tauri SQLite Pluginを使う

React側から比較的簡単にSQLiteを扱えます。

### 方針B: Rust側にDBコマンドを実装する

より堅牢です。

```text
React
↓ invoke
Rust command
↓
SQLite
```

初期実装では、方針Aで十分です。

## 31.3 Phase 3: DB初期化

アプリ起動時に以下を行います。

```text
1. DBファイルが存在するか確認
2. なければ作成
3. schema.sqlを実行
4. settingsの初期値を投入
```

## 31.4 Phase 4: 打刻画面作成

実装内容:

- 4種類の打刻ボタン
- QR入力欄
- Enter検知
- 打刻処理呼び出し
- 成功/失敗表示

## 31.5 Phase 5: 従業員管理

実装内容:

- 従業員一覧
- 従業員追加
- 従業員編集
- 従業員無効化
- QR内容生成

## 31.6 Phase 6: QRコード生成

実装内容:

- QRコードライブラリ導入
- qr_tokenに保存された従業員番号・従業員名からQR画像生成
- 印刷画面作成

## 31.7 Phase 7: 打刻履歴

実装内容:

- 打刻一覧表示
- 日付範囲フィルター
- 従業員名表示
- 種別の日本語表示

## 31.8 Phase 8: CSV出力

実装内容:

- 期間指定
- CSV生成
- ファイル保存
- UTF-8 BOM対応

## 31.9 Phase 9: バックアップ

実装内容:

- DBファイルコピー
- バックアップ保存先選択
- 復元処理

## 31.10 Phase 10: 配布ビルド

```bash
npm run tauri build
```

Windows向けにはインストーラー、macOS向けにはdmgなどを作成します。

---

# 32. テスト項目

## 32.1 打刻テスト

- 出勤を選択してQRスキャンすると出勤が保存される
- 退勤を選択してQRスキャンすると退勤が保存される
- 休憩開始を選択してQRスキャンすると休憩開始が保存される
- 休憩終了を選択してQRスキャンすると休憩終了が保存される
- 未登録QRを読むとエラーになる
- 無効化従業員のQRを読むとエラーになる

## 32.2 10秒ルールテスト

- 同じ従業員が10秒以内に同じ種別で打刻した場合、直前レコードが更新される
- 同じ従業員が10秒以内に別種別で打刻した場合、直前レコードが更新される
- 同じ従業員が11秒後に打刻した場合、新規レコードが作成される
- 別の従業員が10秒以内に打刻した場合、それぞれ別レコードになる

## 32.3 CSV出力テスト

- 指定期間の打刻だけ出力される
- 従業員名が正しく出る
- 種別が日本語で出る
- Excelで文字化けしない
- 打刻日時の形式が正しい

## 32.4 バックアップテスト

- DBファイルをバックアップできる
- バックアップファイルから復元できる
- 復元後に従業員と打刻履歴が残っている

---

# 33. 運用上の注意点

## 33.1 本人確認はしない

本アプリは性善説で運用します。

QRコードを持っている人を、その従業員本人として扱います。

そのため、QRコードの貸し借りや代理打刻は技術的には防げません。

これは仕様です。

## 33.2 PC時刻に依存する

完全オフラインのため、打刻時刻はPCの時計に依存します。

PC時刻がズレていると、打刻時刻もズレます。

必要であれば、起動時に現在時刻を大きく表示し、管理者が確認できるようにします。

## 33.3 バックアップは重要

クラウド同期をしないため、PC故障時にDBファイルが失われる可能性があります。

そのため、定期バックアップ機能は重要です。

## 33.4 従業員は削除しない

過去の打刻ログとの整合性を保つため、従業員は削除ではなく無効化します。

---

# 34. セキュリティ方針

## 34.1 強固なセキュリティは目指さない

本アプリは、厳密な本人確認や不正防止を目的としません。

優先するのは、軽量性・簡単さ・オフライン性です。

## 34.2 最低限守ること

- QRコードに従業員番号と従業員名が直接入る前提で運用する
- 従業員削除ではなく無効化する
- DBファイルを簡単にバックアップできるようにする
- 管理画面には簡易パスワードを付ける
- CSV出力は管理者操作に限定する

## 34.3 管理画面パスワード

初期実装では簡易パスワードで十分です。

例:

```text
管理画面を開く
↓
4桁〜8桁の管理者PINを入力
↓
管理画面表示
```

完全な認証基盤は不要です。

---

# 35. 将来拡張案

初期実装では不要ですが、将来的には以下を追加できます。

## 35.1 集計CSV

出勤・退勤・休憩を集計して、日別の勤務時間を出す機能です。

例:

```csv
従業員番号,従業員名,勤務日,出勤,退勤,休憩時間,実働時間
A001,山田 太郎,2026-04-26,09:00,18:00,01:00,08:00
```

## 35.2 打刻修正履歴

管理者が打刻を修正した場合に、変更前後の値を残す機能です。

## 35.3 自動バックアップ

アプリ終了時や日次でDBを自動コピーします。

## 35.4 外部ストレージバックアップ

USBメモリやNASにDBを保存する機能です。

## 35.5 複数端末対応

完全オフライン思想とはやや相性が悪いですが、将来的にLAN内同期や手動統合機能を追加できます。

---

# 36. 最小リリース基準

初回リリースでは、以下が動けば十分です。

```text
1. 従業員を登録できる
2. 従業員ごとにQRコードを発行できる
3. 出勤・退勤・休憩開始・休憩終了を選べる
4. QRスキャンで打刻できる
5. 同じ従業員の10秒以内連続打刻は直前打刻を更新する
6. 打刻履歴を確認できる
7. CSV出力できる
8. DBをバックアップできる
```

これ以上の機能は初期リリースでは不要です。

---

# 37. 完成後のプロダクト説明文

## 37.1 短い説明

> PCとQRスキャナだけで使える、完全オフラインの軽量打刻ソフトです。  
> スタッフは打刻種別を選んでQRをかざすだけ。  
> 月末にはCSVで打刻ログを出力できます。

## 37.2 LP向け説明

> ネット不要。ログイン不要。本人確認なし。  
> QRコードをかざすだけで、出勤・退勤・休憩をローカル保存。  
> 小さな現場のための、シンプルなオフライン打刻ソフトです。

---

# 38. まとめ

本アプリは、勤怠管理SaaSではありません。

目的は、紙タイムカードやExcel管理を、最小限のデジタル化で置き換えることです。

設計上の最重要ポイントは以下です。

```text
完全オフライン
QRスキャンのみ
QRコードには従業員番号・従業員名を直接含める
本人確認なし
顔写真なし
出勤退勤は手動選択
休憩開始・休憩終了も手動選択
SQLite 1ファイル
生ログCSV出力
10秒以内連続打刻は最後の打刻を正とする
```

この仕様であれば、どのエンジニアが読んでも、目的・構造・DB・主要処理・構築手順を把握し、実装に入ることができます。

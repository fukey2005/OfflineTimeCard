# QR打刻Box / Offline QR Time Card

PC と USB QR コードスキャナだけで使う、完全オフラインの軽量打刻ソフトです。

## 実装範囲

- 出勤、退勤、休憩開始、休憩終了の手動選択打刻
- QR スキャナ入力をキーボード入力として受け取る打刻画面
- 同一従業員の連続打刻を設定秒数以内なら直前レコード更新
- 従業員登録、編集、無効化
- 従業員番号・従業員名を直接含むQRコードの発行、更新、印刷
- QR 診断によるスキャナ入力と登録トークンの照合
- 打刻履歴の一覧、日付範囲/従業員/種別フィルター
- 生ログ CSV 出力
- SQLite DB のバックアップ、復元
- 事業所名、日付切り替え時刻、連続打刻上書き秒数、CSV 文字コード、管理 PIN の設定

## 技術構成

- Tauri 2
- React 19
- TypeScript
- SQLite
- Rust + rusqlite

## 開発コマンド

```bash
npm install
npm run tauri:dev
```

## ビルド

```bash
npm run build
npm run tauri:build
```

macOS では以下に成果物が生成されます。

```text
src-tauri/target/release/bundle/macos/QR打刻Box.app
src-tauri/target/release/bundle/dmg/QR打刻Box_0.1.0_aarch64.dmg
```

## 初期値

- 事業所名: QR打刻Box
- 日付切り替え時刻: 5
- 連続打刻上書き秒数: 10
- CSV文字コード: UTF-8 BOM付き
- 管理PIN: 1234

運用前に管理 PIN を変更してください。

## QR内容

QRコードには従業員番号と従業員名を直接含めます。

```text
EMPLOYEE_CODE=A001;EMPLOYEE_NAME=山田 太郎
```

従業員番号または従業員名を編集した場合はQR内容も更新されるため、QRカードを再印刷してください。

一部のQRスキャナが文字コードの10進数列を出力する場合は、アプリ側でQR内容へデコードして照合します。
# OfflineTimeCard

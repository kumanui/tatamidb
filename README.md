# TatamiDB

データを圧縮して保存する、小さな IndexedDB ラッパーです。外部ライブラリは使いません。

## 特徴

- `set` / `get` だけで読み書きできます
- 1KB以上のデータは gzip で圧縮します（小さくならない場合はそのまま保存します）
- 取り出すときは自動で展開します

## 使い方

`tatamidb.js` をプロジェクトに置いて読み込みます。

```html
<script type="module">
  import { TatamiDB } from "./tatamidb.js";

  const db = await TatamiDB.open("myApp");
  await db.set("memo", { text: "こんにちは" });
  console.log(await db.get("memo")); // { text: "こんにちは" }
</script>
```

`import` を使うため、ファイルを直接開くのではなく、ローカルサーバーやWebサーバー上で動かしてください。

## API

| メソッド | 内容 |
|---|---|
| `TatamiDB.open(name)` | データベースを開きます |
| `db.set(key, value)` | 値を保存します（同じキーは上書き） |
| `db.get(key)` | 値を取り出します。なければ `undefined` |
| `db.delete(key)` | 値を削除します |
| `db.keys()` | すべてのキーを配列で返します |
| `db.clear()` | すべて削除します |
| `db.close()` | 接続を閉じます |

すべて Promise を返します（`close` を除く）。

## 注意

- 保存できるのは JSON にできる値です。`Date` は文字列になり、`Map` や `Blob` の中身は失われます。
- 圧縮の効果はデータによって変わります。繰り返しの多い文章やJSONほど小さくなります。
- `CompressionStream` に対応したブラウザ（最近の Chrome、Edge、Firefox、Safari）が必要です。

## デモ

`demo.html` はライブラリを組み込んだメモアプリです。ブラウザで開いて試せます。

## ライセンス

MIT

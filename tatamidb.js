// TatamiDB: 圧縮して保存する、小さな IndexedDB ラッパー
const STORE = "kv";
const MIN_SIZE = 1024; // これ未満(バイト)のデータは圧縮しない

const pipe = (data, transform) =>
  new Response(new Blob([data]).stream().pipeThrough(transform)).arrayBuffer();

async function pack(value) {
  const json = JSON.stringify(value);
  if (json === undefined) throw new TypeError("JSONにできない値は保存できません");
  const raw = new TextEncoder().encode(json);
  if (raw.byteLength >= MIN_SIZE) {
    const zipped = await pipe(raw, new CompressionStream("gzip"));
    // 小さくなった場合だけ圧縮版を使う
    if (zipped.byteLength < raw.byteLength) return { z: true, data: zipped };
  }
  return { z: false, data: json };
}

async function unpack({ z, data }) {
  const json = z
    ? new TextDecoder().decode(await pipe(data, new DecompressionStream("gzip")))
    : data;
  return JSON.parse(json);
}

export class TatamiDB {
  #db;
  constructor(db) { this.#db = db; }

  static open(name) {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(name, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => db.close();
        resolve(new TatamiDB(db));
      };
      req.onerror = () => reject(req.error);
    });
  }

  // トランザクションの完了を待ってから結果を返す
  #run(mode, action) {
    return new Promise((resolve, reject) => {
      const tx = this.#db.transaction(STORE, mode);
      const req = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = tx.onerror = () => reject(tx.error ?? req.error);
    });
  }

  async set(key, value) {
    const record = await pack(value); // 圧縮はトランザクションの外で行う
    await this.#run("readwrite", (s) => s.put(record, key));
  }

  async get(key) {
    const record = await this.#run("readonly", (s) => s.get(key));
    return record === undefined ? undefined : unpack(record);
  }

  async delete(key) { await this.#run("readwrite", (s) => s.delete(key)); }
  keys() { return this.#run("readonly", (s) => s.getAllKeys()); }
  async clear() { await this.#run("readwrite", (s) => s.clear()); }
  close() { this.#db.close(); }
}

import type { Bounds } from '@portfolio/runtime';

// One IndexedDB record per app. A fresh session only reads its floating bounds.
export async function openGeometry() {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('portfolio-window-geometry', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('bounds');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  db.onversionchange = () => db.close();
  return {
    read(id: string): Promise<Bounds | undefined> {
      return new Promise((resolve, reject) => {
        const request = db.transaction('bounds').objectStore('bounds').get(id);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const b = request.result;
          resolve(
            b && [b.x, b.y, b.width, b.height].every(Number.isFinite)
              ? b
              : undefined,
          );
        };
      });
    },
    write(id: string, bounds: Bounds): Promise<void> {
      return new Promise((resolve, reject) => {
        const tx = db.transaction('bounds', 'readwrite');
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
        tx.objectStore('bounds').put(bounds, id);
      });
    },
  };
}

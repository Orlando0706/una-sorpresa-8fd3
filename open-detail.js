(async () => {
  const status = document.querySelector('#loading p');
  const fragment = location.hash.slice(1);
  if (!/^[\w-]{43}$/.test(fragment)) {
    status.textContent = 'Para abrir este detalle, usa el enlace completo que te enviaron.';
    return;
  }
  try {
    const bytes = Uint8Array.from(atob(fragment.replace(/-/g, '+').replace(/_/g, '/') + '='), (c) => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);
    const files = new Map();
    async function fetchSecret(path) {
      const response = await fetch(`${path}.bin`);
      if (!response.ok) throw new Error('No se pudo cargar el archivo.');
      const b = new Uint8Array(await response.arrayBuffer());
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12));
    }
    window.detailAsset = (path) => {
      if (!files.has(path)) {
        const type = path.endsWith('.mp3') ? 'audio/mpeg' : 'image/webp';
        const request = fetchSecret(path).then((buffer) => URL.createObjectURL(new Blob([buffer], { type })));
        files.set(path, request);
        request.catch(() => files.delete(path));
      }
      return files.get(path);
    };
    window.detailAsset('assets/audio/nuestra-cancion.mp3').catch(() => {});
    const [markup, logic] = await Promise.all([fetchSecret('detail'), fetchSecret('behavior')]);
    const script = document.createElement('script');
    script.textContent = new TextDecoder().decode(logic);
    document.body.innerHTML = new TextDecoder().decode(markup);
    document.body.append(script);
  } catch {
    status.textContent = 'No pudimos abrir tu detalle. Comprueba que el enlace esté completo e inténtalo de nuevo.';
  }
})();

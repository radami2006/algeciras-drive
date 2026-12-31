// The portable build indexes slices of small base64 blocks, so a first
// conversation or effect never needs to parse the entire voice library.
const index = document.getElementById('voces');
const spans = index && JSON.parse(index.textContent);

export async function voiceBytes(id) {
  if (!spans) {
    const response = await fetch('./voces/' + id + '.mp3');
    if (!response.ok) throw Error(response.status);
    return response.arrayBuffer()
  }
  const [block, start, end] = spans[id];
  const text = document.getElementById('voice-block-' + block).textContent.slice(start, end);
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text).buffer;
  const raw = atob(text), out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out.buffer
}

import Pico from "/vendor/pico/svoxpico.js";

// Motor aislado en un worker. Solo se descargan los archivos de la voz.
async function createVoice() {
  const resources = ["es-ES_ta.bin", "es-ES_zl0_sg.bin"];
  const [m, ...files] = await Promise.all([
    Pico(),
    ...resources.map(async (file) => {
      const response = await fetch("/vendor/pico/" + file);
      if (!response.ok) throw Error();
      return new Uint8Array(await response.arrayBuffer());
    }),
  ]);
  function check(code) {
    if (code !== 0) throw Error("Pico " + code);
  }
  const allocate = m._malloc,
    encoder = new TextEncoder();
  const ptr = allocate(4),
    name = allocate(256),
    input = allocate(4096),
    voice = allocate(8);
  const value = () => m.HEAPU32[ptr >> 2];
  const write = (address, text) =>
    m.HEAPU8.set(encoder.encode(text + "\0"), address);
  check(m._pico_initialize(allocate(4 * 1024 * 1024), 4 * 1024 * 1024, ptr));
  const system = value();
  write(voice, "Vivi");
  check(m._pico_createVoiceDefinition(system, voice));
  resources.forEach((file, i) => {
    m.FS.writeFile("/" + file, files[i]);
    write(input, "/" + file);
    check(m._pico_loadResource(system, input, ptr));
    check(m._pico_getResourceName(system, value(), name));
    check(m._pico_addResourceToVoiceDefinition(system, voice, name));
  });
  check(m._pico_newEngine(system, voice, ptr));
  const engine = value(),
    audio = allocate(8192),
    type = allocate(4);
  return (text) => {
    const bytes = encoder.encode(text + "\0");
    if (bytes.length > 4096) throw Error();
    m.HEAPU8.set(bytes, input);
    const blocks = [];
    let size = 0,
      pos = 0;
    while (pos < bytes.length) {
      check(m._pico_putTextUtf8(engine, input + pos, bytes.length - pos, ptr));
      const count = m.HEAPU16[ptr >> 1];
      if (!count) throw Error();
      pos += count;
      let code;
      do {
        code = m._pico_getData(engine, audio, 8192, ptr, type);
        if (code !== 200 && code !== 201) throw Error("Pico " + code);
        const length = m.HEAPU16[ptr >> 1] / 2;
        if (length) {
          blocks.push(m.HEAP16.slice(audio >> 1, (audio >> 1) + length));
          size += length;
        }
      } while (code === 201);
    }
    const pcm = new Float32Array(size);
    let offset = 0;
    for (const block of blocks)
      for (const sample of block) pcm[offset++] = sample / 32768;
    return pcm;
  };
}

let voice;
self.onmessage = async ({ data }) => {
  try {
    voice ??= createVoice();
    const speak = await voice;
    const pcm = speak(data);
    self.postMessage(pcm, [pcm.buffer]);
  } catch (error) {
    self.postMessage(null);
  }
};

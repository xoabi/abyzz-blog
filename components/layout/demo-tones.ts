import type { PlayerTrack } from "@/lib/music";

const tones = [
  { title: "Signal A", notes: [196, 247, 294, 392], seconds: 12 },
  { title: "Signal B", notes: [220, 330, 277, 440], seconds: 15 },
  { title: "Signal C", notes: [174, 261, 349, 261], seconds: 18 },
] as const;

function wave(samples: Float32Array, rate: number) {
  const data = new DataView(new ArrayBuffer(44 + samples.length * 2));
  function tag(start: number, text: string) {
    for (let i = 0; i < text.length; i++) {
      data.setUint8(start + i, text.charCodeAt(i));
    }
  }
  tag(0, "RIFF");
  data.setUint32(4, data.byteLength - 8, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, 1, true);
  data.setUint32(24, rate, true);
  data.setUint32(28, rate * 2, true);
  data.setUint16(32, 2, true);
  data.setUint16(34, 16, true);
  tag(36, "data");
  data.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, index) => {
    data.setInt16(44 + index * 2, sample * 32767, true);
  });
  return new Blob([data.buffer], { type: "audio/wav" });
}

export function createDemoTones() {
  return tones.map(({ title, notes, seconds }, index) => {
    const sampleRate = 8000;
    const buffer = new AudioBuffer({
      sampleRate,
      length: sampleRate * seconds,
      numberOfChannels: 1,
    });
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = i / sampleRate;
      const beat = t / 0.75;
      const phase = beat % 1;
      const envelope = Math.min(1, phase * 16, (1 - phase) * 5);
      const pitch = notes[Math.floor(beat) % notes.length]!;
      const cycle = 2 * Math.PI * pitch * t;
      samples[i] =
        0.19 * envelope * (Math.sin(cycle) + 0.15 * Math.sin(2 * cycle));
    }
    const track: PlayerTrack = {
      videoId: "demo-" + (index + 1),
      title,
      artist: "Demo tones",
      field: index === 2 ? "beta" : "alpha",
    };
    return { track, url: URL.createObjectURL(wave(samples, sampleRate)) };
  });
}

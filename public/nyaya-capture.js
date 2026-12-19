// The browser resamples the microphone to the AudioContext rate (16 kHz).
class NyayaCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Int16Array(1600);
    this.size = 0;
    this.port.onmessage = () => {
      this.port.postMessage(this.buffer.slice(0, this.size));
      this.port.postMessage(null);
      this.closed = true;
    };
  }
  process(inputs) {
    if (this.closed) return false;
    const input = inputs[0]?.[0];
    if (input)
      for (const sample of input) {
        this.buffer[this.size++] = Math.round(
          Math.max(-1, Math.min(1, sample)) * 32767,
        );
        if (this.size === this.buffer.length) {
          this.port.postMessage(this.buffer);
          this.size = 0;
        }
      }
    return true;
  }
}
registerProcessor("nyaya-capture", NyayaCapture);

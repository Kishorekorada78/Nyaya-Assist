"""One offline utterance. Plain UTF-8 on stdin, mono WAV on stdout."""
import ctypes as c
import io
from pathlib import Path
import sys
import wave
import espeakng_loader as engine

def synthesize(text,lang):
    if lang not in ('en','hi','ta','te') or not 0<len(text)<=700 or '\0' in text:
        raise ValueError("Invalid utterance")
    lib=c.CDLL(str(engine.get_library_path()))
    root=Path(engine.__file__).parent
    data=next(root.rglob('espeak-ng-data'))
    lib.espeak_Initialize.argtypes=[c.c_int,c.c_int,c.c_char_p,c.c_int]
    rate=lib.espeak_Initialize(2,0,str(data.parent).encode('utf8'),0)
    if rate<=0:raise RuntimeError('Speech engine unavailable')
    samples=bytearray()
    @c.CFUNCTYPE(c.c_int,c.c_void_p,c.c_int,c.c_void_p)
    def receive(pointer,count,events):
        if pointer and count>0:
            if len(samples)+2*count>5500000:return 1
            samples.extend(c.string_at(pointer,2*count))
        return 0
    lib.espeak_SetSynthCallback(receive)
    if lib.espeak_SetVoiceByName(lang.encode('ascii'))!=0:raise RuntimeError('Missing voice')
    lib.espeak_Synth.argtypes=[c.c_char_p,c.c_size_t,c.c_uint,c.c_int,c.c_uint,c.c_uint,c.c_void_p,c.c_void_p]
    buf=text.encode('utf8')
    # UTF-8 only, no SSML. Synchronous mode completes before the callback expires.
    if lib.espeak_Synth(buf,len(buf)+1,0,1,0,1,None,None)!=0 or not any(samples):
        raise RuntimeError('Speech synthesis failed')
    out=io.BytesIO()
    with wave.open(out,'wb') as wav:
        wav.setparams((1,2,rate,0,'NONE','not compressed'))
        wav.writeframes(samples)
    return out.getvalue()

if __name__=='__main__':
    sys.stdout.buffer.write(synthesize(sys.stdin.read(701),sys.argv[1]))

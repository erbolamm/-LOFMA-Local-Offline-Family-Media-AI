import pyaudio
import wave
import threading
import io

class AudioService:
    def __init__(self):
        self.chunk = 1024
        self.format = pyaudio.paInt16
        self.channels = 2
        self.rate = 44100
        self.p = pyaudio.PyAudio()
        self.device_index = self._find_stereo_mix()
        
    def _find_stereo_mix(self):
        # Buscamos el dispositivo "Mezcla estéreo" o similar para capturar audio del sistema
        # Manejamos posibles errores de codificación en el nombre
        target = ["mezcla", "stereo mix", "wave out", "what u hear"]
        for i in range(self.p.get_device_count()):
            try:
                dev = self.p.get_device_info_by_index(i)
                # Intentamos limpiar el nombre por si hay caracteres raros de codificación
                raw_name = dev.get('name', '')
                name = raw_name.encode('utf-8', 'ignore').decode('utf-8').lower()
                
                if any(t in name for t in target) and dev.get('maxInputChannels', 0) > 0:
                    print(f"AudioService: Usando dispositivo {i}: {raw_name}")
                    return i
            except:
                continue
        print("AudioService: No se encontró Mezcla Estéreo. Usando dispositivo por defecto.")
        return None

    def _get_wav_header(self):
        # Genera un cabezal WAV básico para que el navegador reconozca el stream
        rate = self.rate
        channels = self.channels
        bits = 16
        
        header = b'RIFF'
        header += (0x7FFFFFFF).to_bytes(4, 'little') # Tamaño falso (grande)
        header += b'WAVE'
        header += b'fmt '
        header += (16).to_bytes(4, 'little')
        header += (1).to_bytes(2, 'little')
        header += (channels).to_bytes(2, 'little')
        header += (rate).to_bytes(4, 'little')
        header += (rate * channels * bits // 8).to_bytes(4, 'little')
        header += (channels * bits // 8).to_bytes(2, 'little')
        header += (bits).to_bytes(2, 'little')
        header += b'data'
        header += (0x7FFFFFFB).to_bytes(4, 'little') # Tamaño de datos falso
        return header

    def get_audio_stream(self):
        stream = self.p.open(format=self.format,
                             channels=self.channels,
                             rate=self.rate,
                             input=True,
                             input_device_index=self.device_index,
                             frames_per_buffer=self.chunk)
        
        try:
            # Primero enviamos el cabezal WAV
            yield self._get_wav_header()
            
            while True:
                data = stream.read(self.chunk, exception_on_overflow=False)
                yield data
        finally:
            stream.stop_stream()
            stream.close()

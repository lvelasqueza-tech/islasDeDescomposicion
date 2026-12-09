const backgroundAudio = document.querySelector('#background-audio');
const audioToggle = document.querySelector('.audio-toggle');
const audioVolume = document.querySelector('.audio-volume');
const audioStatus = document.querySelector('.audio-status');

if (backgroundAudio && audioToggle && audioVolume && audioStatus) {
  backgroundAudio.volume = Number(audioVolume.value);

  function actualizarEstadoAudio() {
    const isPlaying = !backgroundAudio.paused;
    audioToggle.setAttribute('aria-pressed', String(isPlaying));
    audioToggle.setAttribute(
      'aria-label',
      isPlaying ? 'Desactivar audio de fondo' : 'Activar audio de fondo',
    );
  }

  audioVolume.addEventListener('input', () => {
    backgroundAudio.volume = Number(audioVolume.value);
  });

  audioToggle.addEventListener('click', async () => {
    audioStatus.textContent = '';
    if (backgroundAudio.paused) {
      try {
        await backgroundAudio.play();
      } catch (error) {
        audioStatus.textContent = 'No se pudo activar el audio de fondo.';
        console.error('No se pudo activar el audio de fondo.', error);
      }
    } else {
      backgroundAudio.pause();
    }
  });

  backgroundAudio.addEventListener('play', actualizarEstadoAudio);
  backgroundAudio.addEventListener('pause', actualizarEstadoAudio);
  backgroundAudio.addEventListener('error', () => {
    audioStatus.textContent = 'No se pudo cargar el audio de fondo.';
    console.error('No se pudo cargar el audio de fondo.', backgroundAudio.error);
  });
}

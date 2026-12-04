const welcome = document.querySelector('#welcome');
const mainContent = document.querySelector('#mainContent');
const playOurMusicButton = document.querySelector('#playOurMusic');
const enterWithoutMusicButton = document.querySelector('#enterWithoutMusic');
const welcomeMusicStatus = document.querySelector('#welcomeMusicStatus');
const readAgainButton = document.querySelector('#readAgain');
const answerForm = document.querySelector('#answerForm');
const saveStatus = document.querySelector('#saveStatus');
const submitAnswersButton = document.querySelector('#submitAnswers');
const quizForm = document.querySelector('#quizForm');
const quizResult = document.querySelector('#quizResult');
const resetQuiz = document.querySelector('#resetQuiz');
const storyMessageStatus = document.querySelector('#storyMessageStatus');
const storyLetters = document.querySelector('#storyLetters');
const musicAudio = document.querySelector('#musicAudio');
const musicPlayer = document.querySelector('#musicPlayer');
const musicPlayerStatus = document.querySelector('#musicPlayerStatus');
const musicTrackTitle = document.querySelector('#musicTrackTitle');
const musicArtist = document.querySelector('#musicArtist');
const musicVisualizer = document.querySelector('#musicVisualizer');
const toggleMusicButton = document.querySelector('#toggleMusic');
const previousTrackButton = document.querySelector('#previousTrack');
const nextTrackButton = document.querySelector('#nextTrack');
const muteMusicButton = document.querySelector('#muteMusic');
const musicProgress = document.querySelector('#musicProgress');
const musicVolume = document.querySelector('#musicVolume');
const currentTimeLabel = document.querySelector('#currentTime');
const totalTimeLabel = document.querySelector('#totalTime');
const MUSIC_BUCKET = 'friendship-music';
const MUSIC_PREFERENCE_KEY = 'zarka-imaad-music-choice';
const MUSIC_VOLUME_KEY = 'zarka-imaad-music-volume';

let playlist = [];
let currentTrackIndex = -1;
let playlistReady = false;
let musicLoadError = false;
let fadeFrame = 0;

function revealMainSite() {
  window.scrollTo(0, 0);
  welcome.classList.add('is-hidden');
  welcome.setAttribute('aria-hidden', 'true');
  mainContent.setAttribute('aria-hidden', 'false');
  mainContent.classList.add('is-live');
  musicPlayer.hidden = false;
}

function replayWelcome() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
  mainContent.classList.remove('is-live');
  mainContent.setAttribute('aria-hidden', 'true');
  welcome.classList.remove('is-hidden');
  welcome.setAttribute('aria-hidden', 'false');
}

readAgainButton.addEventListener('click', replayWelcome);

const starContainer = document.querySelector('#floatingStars');
for (let index = 0; index < 17; index += 1) {
  const star = document.createElement('span');
  star.className = 'floating-star';
  star.textContent = index % 3 === 0 ? '✦' : '·';
  star.style.left = `${(index * 37 + 11) % 100}%`;
  star.style.top = `${(index * 53 + 7) % 100}%`;
  star.style.fontSize = `${index % 3 === 0 ? 13 : 20}px`;
  star.style.animationDelay = `${(index % 7) * -0.8}s`;
  starContainer.append(star);
}

const revealElements = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add('in-view'));
}

function setSubmissionStatus(message, isError) {
  saveStatus.textContent = message;
  saveStatus.classList.toggle('is-error', isError);
}

function configureAnswerSubmission() {
  const backend = window.friendshipSupabase;
  if (!backend || !backend.isConfigured()) {
    submitAnswersButton.disabled = true;
    setSubmissionStatus('Online submission is not configured. Your answers have not been sent.', true);
    return;
  }

  submitAnswersButton.disabled = false;
  setSubmissionStatus('Supabase settings are present. Your answers are sent only after you submit and the database confirms receipt.', false);
}

answerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitAnswersButton.disabled = true;
  submitAnswersButton.textContent = 'Sending securely…';
  setSubmissionStatus('Sending your answers to the private database…', false);

  (async () => {
    try {
      const answers = Object.fromEntries(
        Array.from(answerForm.querySelectorAll('[name]')).map((field) => [field.name, field.value.trim()])
      );
      if (Object.values(answers).some((answer) => !answer)) {
        throw new Error('Please answer all nine questions before submitting.');
      }

      const backend = window.friendshipSupabase;
      if (!backend || !backend.isConfigured()) {
        throw new Error('Supabase is not configured. Your answers have not been sent.');
      }

      const supabase = await backend.getPublicClient();
      const { error } = await supabase.from('zarka_friendship_answers').insert(answers);
      if (error) throw error;

      answerForm.reset();
      setSubmissionStatus('Your answers were submitted successfully. Imaad can read them in his private dashboard.', false);
    } catch (error) {
      console.error('Friendship answer submission failed:', error);
      const detail = error instanceof Error ? error.message : 'Unexpected error.';
      setSubmissionStatus(`Submission failed. Your answers were not confirmed as sent. ${detail}`, true);
    } finally {
      submitAnswersButton.disabled = !window.friendshipSupabase || !window.friendshipSupabase.isConfigured();
      submitAnswersButton.innerHTML = 'Submit My Answers to Imaad <span aria-hidden="true">↗</span>';
    }
  })();
});

storyLetters.querySelectorAll('.letter-toggle').forEach((button) => {
  button.addEventListener('click', () => {
    const card = button.closest('.secret-letter');
    const content = card.querySelector('.letter-content');
    const isOpen = button.getAttribute('aria-expanded') === 'true';

    if (isOpen) {
      button.setAttribute('aria-expanded', 'false');
      card.classList.remove('is-open');
      content.classList.remove('is-open');
      window.setTimeout(() => {
        if (button.getAttribute('aria-expanded') === 'false') content.hidden = true;
      }, 700);
      return;
    }

    content.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    card.classList.add('is-open');
    window.requestAnimationFrame(() => content.classList.add('is-open'));
  });
});

async function loadStoryMessages() {
  const backend = window.friendshipSupabase;
  if (!backend || !backend.isConfigured()) {
    storyMessageStatus.textContent = 'Imaad’s notes are not connected yet. No personal messages are being shown.';
    storyMessageStatus.classList.add('is-error');
    return;
  }

  try {
    const supabase = await backend.getPublicClient();
    const { data, error } = await supabase
      .from('imaad_story_messages')
      .select('key, message');
    if (error) throw error;

    const messages = new Map((data || []).map((item) => [item.key, item.message]));
    storyLetters.querySelectorAll('.secret-letter').forEach((card) => {
      const message = messages.get(card.dataset.letterKey);
      const messageElement = card.querySelector('.letter-message');
      messageElement.textContent = message && message.trim()
        ? message
        : 'Imaad has not written this note yet.';
    });
    storyMessageStatus.textContent = 'These notes are written and managed by Imaad.';
    storyMessageStatus.classList.remove('is-error');
  } catch (error) {
    console.error('Could not load Imaad’s public story notes:', error);
    storyMessageStatus.textContent = 'Imaad’s notes could not be loaded. No personal messages were displayed.';
    storyMessageStatus.classList.add('is-error');
  }
}

function readMusicPreference() {
  try {
    return window.localStorage.getItem(MUSIC_PREFERENCE_KEY);
  } catch (error) {
    console.warn('Music preference storage is unavailable:', error);
    return null;
  }
}

function saveMusicPreference(value) {
  try {
    window.localStorage.setItem(MUSIC_PREFERENCE_KEY, value);
  } catch (error) {
    console.warn('Music preference could not be saved:', error);
  }
}

function getSavedVolume() {
  try {
    const storedVolume = window.localStorage.getItem(MUSIC_VOLUME_KEY);
    if (storedVolume === null) return 1;
    const savedVolume = Number(storedVolume);
    return Number.isFinite(savedVolume) && savedVolume >= 0 && savedVolume <= 1 ? savedVolume : 1;
  } catch (error) {
    console.warn('Music volume preference is unavailable:', error);
    return 1;
  }
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function setMusicControlsEnabled(enabled) {
  [toggleMusicButton, previousTrackButton, nextTrackButton, muteMusicButton, musicProgress, musicVolume]
    .forEach((control) => { control.disabled = !enabled; });
}

function updatePlaybackControls() {
  const isPlaying = !musicAudio.paused && !musicAudio.ended;
  musicPlayer.classList.toggle('is-playing', isPlaying);
  toggleMusicButton.textContent = isPlaying ? 'Ⅱ' : '▶';
  toggleMusicButton.setAttribute('aria-label', isPlaying ? 'Pause music' : 'Play music');
  muteMusicButton.textContent = musicAudio.muted ? 'MUTED' : 'VOL';
  muteMusicButton.setAttribute('aria-label', musicAudio.muted ? 'Unmute music' : 'Mute music');
}

function fadeAudioTo(targetVolume, duration, onComplete) {
  window.cancelAnimationFrame(fadeFrame);
  const startVolume = musicAudio.volume;
  const startTime = performance.now();

  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    musicAudio.volume = startVolume + (targetVolume - startVolume) * progress;
    if (progress < 1) {
      fadeFrame = window.requestAnimationFrame(step);
    } else if (onComplete) {
      onComplete();
    }
  }

  fadeFrame = window.requestAnimationFrame(step);
}

function startCurrentTrack() {
  if (currentTrackIndex < 0 || !playlist.length) {
    musicPlayerStatus.textContent = 'There are no published songs yet.';
    return;
  }

  window.cancelAnimationFrame(fadeFrame);
  saveMusicPreference('play');
  musicAudio.volume = 0;
  const playRequest = musicAudio.play();
  playRequest.then(() => {
    fadeAudioTo(Number(musicVolume.value), 800);
    musicPlayerStatus.textContent = 'Playing Imaad’s soundtrack.';
  }).catch((error) => {
    console.error('Music playback could not start:', error);
    musicPlayerStatus.textContent = 'Playback did not start. Tap play again or choose another track.';
    updatePlaybackControls();
  });
}

function setCurrentTrack(index, autoplay) {
  if (!playlist.length) return;
  window.cancelAnimationFrame(fadeFrame);
  currentTrackIndex = (index + playlist.length) % playlist.length;
  const track = playlist[currentTrackIndex];
  musicTrackTitle.textContent = track.title;
  musicArtist.textContent = track.artist;
  musicAudio.pause();
  musicAudio.src = track.publicUrl;
  musicAudio.load();
  musicProgress.value = '0';
  currentTimeLabel.textContent = '0:00';
  totalTimeLabel.textContent = '0:00';

  if (autoplay) {
    startCurrentTrack();
  } else {
    musicAudio.volume = Number(musicVolume.value);
    musicPlayerStatus.textContent = `${playlist.length} ${playlist.length === 1 ? 'song' : 'songs'} ready.`;
  }
}

async function loadMusicLibrary() {
  const backend = window.friendshipSupabase;
  if (!backend || !backend.isConfigured()) {
    musicLoadError = true;
    musicPlayerStatus.textContent = 'Music is unavailable until Supabase is configured.';
    welcomeMusicStatus.textContent = 'The online music library is not configured yet. You can still enter without music.';
    return;
  }

  musicPlayerStatus.textContent = 'Loading Imaad’s music library…';
  welcomeMusicStatus.textContent = 'Checking the music library…';

  try {
    const supabase = await backend.getPublicClient();
    const { data, error } = await supabase
      .from('friendship_music_tracks')
      .select('id, title, artist, storage_path, sort_order, is_default')
      .eq('is_published', true)
      .order('sort_order', { ascending: true });
    if (error) throw error;

    playlist = (data || []).map((track) => ({
      ...track,
      publicUrl: supabase.storage.from(MUSIC_BUCKET).getPublicUrl(track.storage_path).data.publicUrl
    }));
    playlistReady = true;
    musicLoadError = false;

    if (!playlist.length) {
      musicTrackTitle.textContent = 'No songs yet';
      musicArtist.textContent = 'Imaad has not added music';
      musicPlayerStatus.textContent = 'The music library is empty.';
      welcomeMusicStatus.textContent = 'Imaad has not added songs yet. You can enter without music.';
      return;
    }

    setMusicControlsEnabled(true);
    const defaultIndex = playlist.findIndex((track) => track.is_default);
    setCurrentTrack(defaultIndex >= 0 ? defaultIndex : 0, false);
    welcomeMusicStatus.textContent = readMusicPreference() === 'play'
      ? 'You chose music last time. Press Play again to start it.'
      : 'Your soundtrack is ready when you are.';
  } catch (error) {
    musicLoadError = true;
    console.error('Could not load Imaad’s music library:', error);
    musicPlayerStatus.textContent = 'Music could not be loaded. Check the Supabase setup.';
    welcomeMusicStatus.textContent = 'The music library could not be reached. You can still enter without music.';
  }
}

function enterWithoutMusic() {
  saveMusicPreference('off');
  if (!musicAudio.paused) fadeAudioTo(0, 400, () => musicAudio.pause());
  revealMainSite();
}

playOurMusicButton.addEventListener('click', () => {
  if (!window.friendshipSupabase || !window.friendshipSupabase.isConfigured()) {
    welcomeMusicStatus.textContent = 'Music is not configured, so nothing has started. Enter without music or try again after setup.';
    return;
  }
  if (!playlistReady) {
    welcomeMusicStatus.textContent = musicLoadError
      ? 'The music library could not be reached. Nothing has started.'
      : 'The music library is still loading. Please try again in a moment.';
    return;
  }
  if (!playlist.length) {
    welcomeMusicStatus.textContent = 'There are no songs to play yet. You can enter without music.';
    return;
  }

  saveMusicPreference('play');
  setCurrentTrack(currentTrackIndex < 0 ? 0 : currentTrackIndex, true);
  revealMainSite();
});

enterWithoutMusicButton.addEventListener('click', enterWithoutMusic);

toggleMusicButton.addEventListener('click', () => {
  if (musicAudio.paused || musicAudio.ended) {
    if (musicAudio.ended) musicAudio.currentTime = 0;
    startCurrentTrack();
  } else {
    saveMusicPreference('play');
    fadeAudioTo(0, 350, () => {
      musicAudio.pause();
      musicAudio.volume = Number(musicVolume.value);
    });
  }
});

previousTrackButton.addEventListener('click', () => {
  if (!playlist.length) return;
  if (musicAudio.currentTime > 3) {
    musicAudio.currentTime = 0;
    return;
  }
  setCurrentTrack(currentTrackIndex - 1, !musicAudio.paused);
});

nextTrackButton.addEventListener('click', () => {
  if (playlist.length) setCurrentTrack(currentTrackIndex + 1, !musicAudio.paused);
});

muteMusicButton.addEventListener('click', () => {
  musicAudio.muted = !musicAudio.muted;
  updatePlaybackControls();
});

musicVolume.value = String(getSavedVolume());
musicAudio.volume = Number(musicVolume.value);
musicVolume.addEventListener('input', () => {
  const value = Number(musicVolume.value);
  musicAudio.volume = value;
  if (value > 0) musicAudio.muted = false;
  try {
    window.localStorage.setItem(MUSIC_VOLUME_KEY, String(value));
  } catch (error) {
    console.warn('Music volume preference could not be saved:', error);
  }
  updatePlaybackControls();
});

musicProgress.addEventListener('input', () => {
  if (Number.isFinite(musicAudio.duration) && musicAudio.duration > 0) {
    musicAudio.currentTime = musicAudio.duration * Number(musicProgress.value) / 1000;
  }
});

musicAudio.addEventListener('timeupdate', () => {
  if (Number.isFinite(musicAudio.duration) && musicAudio.duration > 0) {
    musicProgress.value = String(Math.round(musicAudio.currentTime / musicAudio.duration * 1000));
  }
  currentTimeLabel.textContent = formatTime(musicAudio.currentTime);
});

musicAudio.addEventListener('loadedmetadata', () => {
  totalTimeLabel.textContent = formatTime(musicAudio.duration);
});

musicAudio.addEventListener('play', updatePlaybackControls);
musicAudio.addEventListener('pause', updatePlaybackControls);
musicAudio.addEventListener('ended', () => {
  if (playlist.length > 1) setCurrentTrack(currentTrackIndex + 1, true);
  else updatePlaybackControls();
});
musicAudio.addEventListener('error', () => {
  musicPlayerStatus.textContent = 'This audio file could not be played. Try another song or check the published file.';
  updatePlaybackControls();
});

function getQuizSelections() {
  const questionNames = ['talks', 'angry', 'apologizes', 'dramatic', 'details', 'random'];
  return questionNames.map((name) => quizForm.querySelector(`input[name="${name}"]:checked`));
}

quizForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const selections = getQuizSelections();

  if (selections.some((selection) => !selection)) {
    quizResult.textContent = 'The official friendship committee needs all six answers before it can rule. ✳';
    return;
  }

  const counts = { imaad: 0, zarka: 0, both: 0 };
  selections.forEach((selection) => { counts[selection.value] += 1; });

  if (counts.imaad === counts.zarka && counts.imaad === counts.both) {
    quizResult.textContent = 'A perfectly balanced friendship. The committee has adjourned for snacks. ✿';
  } else if (counts.imaad === counts.zarka) {
    quizResult.textContent = `A tie! ${counts.imaad} votes for Imaad, ${counts.zarka} for Zarka, and ${counts.both} for “both”. This friendship refuses to pick a favourite.`;
  } else {
    const winner = counts.imaad > counts.zarka ? 'Imaad' : 'Zarka';
    quizResult.textContent = `${winner} takes the very unofficial crown — with ${Math.max(counts.imaad, counts.zarka)} votes. “Both” collected ${counts.both} votes; the sibling energy is undeniable.`;
  }
});

resetQuiz.addEventListener('click', () => {
  quizResult.textContent = '';
});

configureAnswerSubmission();
loadStoryMessages();
loadMusicLibrary();

if (readMusicPreference() === 'play') {
  welcomeMusicStatus.textContent = 'You chose music last time. Press Play again to start it.';
}

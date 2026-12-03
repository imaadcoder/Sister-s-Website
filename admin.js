const adminStatus = document.querySelector('#adminStatus');
const adminLogin = document.querySelector('#adminLogin');
const adminLoginButton = document.querySelector('#adminLoginButton');
const adminDashboard = document.querySelector('#adminDashboard');
const responseListPanel = document.querySelector('#responseListPanel');
const responseList = document.querySelector('#responseList');
const responseCount = document.querySelector('#responseCount');
const answerDetail = document.querySelector('#answerDetail');
const detailSubmittedAt = document.querySelector('#detailSubmittedAt');
const detailAnswers = document.querySelector('#detailAnswers');
const storyMessagesForm = document.querySelector('#storyMessagesForm');
const storyEditList = document.querySelector('#storyEditList');
const saveStoryMessagesButton = document.querySelector('#saveStoryMessages');
const storyAdminStatus = document.querySelector('#storyAdminStatus');
const timelineAddForm = document.querySelector('#timelineAddForm');
const timelineEntries = document.querySelector('#timelineEntries');
const timelineAdminStatus = document.querySelector('#timelineAdminStatus');
const musicUploadForm = document.querySelector('#musicUploadForm');
const musicFileInput = document.querySelector('#musicFile');
const musicPreview = document.querySelector('#musicPreview');
const uploadMusicButton = document.querySelector('#uploadMusic');
const musicAdminList = document.querySelector('#adminMusicList');
const musicAdminStatus = document.querySelector('#musicAdminStatus');
const adminPanels = {
  answers: document.querySelector('#answersPanel'),
  story: document.querySelector('#storyPanel'),
  timeline: document.querySelector('#timelinePanel'),
  music: document.querySelector('#musicPanel')
};
const answerFields = [
  ['first_impression', 'What was your first impression of Imaad?'],
  ['first_conversation', 'Do you remember our first conversation?'],
  ['when_close', 'When did you start considering me close to you?'],
  ['favorite_memory', 'What is your favourite memory with me?'],
  ['appreciate', 'What do you appreciate most about me?'],
  ['never_told', 'What is something you have never told me?'],
  ['three_words', 'Describe our bond in three words.'],
  ['family', 'Do you also consider me family?'],
  ['future', 'What do you hope for our friendship in the future?']
];
const storyMessageDefinitions = [
  ['first-impression', 'My First Impression of Zarka'],
  ['became-special', 'How She Became Special'],
  ['sister-by-choice', 'Why I Call Her My Sister by Choice'],
  ['never-said', 'Things I Never Said'],
  ['appreciate', 'What I Appreciate About Her'],
  ['message', 'A Message Just for Zarka']
];
const musicBucket = 'friendship-music';
const maxAudioBytes = 25 * 1024 * 1024;
const audioTypesByExtension = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  flac: 'audio/flac',
  webm: 'audio/webm'
};

let supabase;
let activeAdminPanel = 'answers';
let timelineRecords = [];
let musicRecords = [];
let previewObjectUrl = '';

function setAdminStatus(message, isError) {
  adminStatus.textContent = message;
  adminStatus.classList.toggle('is-error', isError);
}

function setPanelStatus(element, message, isError) {
  element.textContent = message;
  element.classList.toggle('is-error', isError);
}

function formatSubmissionDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Time unavailable';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

function clearAnswerDetails() {
  responseList.replaceChildren();
  detailAnswers.replaceChildren();
  answerDetail.hidden = true;
  responseListPanel.hidden = false;
  responseCount.textContent = '';
}

function showAnswer(response) {
  responseListPanel.hidden = true;
  answerDetail.hidden = false;
  detailSubmittedAt.textContent = `SUBMITTED ${formatSubmissionDate(response.submitted_at)}`;
  detailAnswers.replaceChildren();

  answerFields.forEach(([field, question]) => {
    const term = document.createElement('dt');
    const answer = document.createElement('dd');
    term.textContent = question;
    answer.textContent = response[field];
    detailAnswers.append(term, answer);
  });
}

function renderAnswers(responses) {
  responseList.replaceChildren();
  responseCount.textContent = `${responses.length} ${responses.length === 1 ? 'response' : 'responses'}`;

  if (!responses.length) {
    const emptyState = document.createElement('p');
    emptyState.className = 'admin-empty';
    emptyState.textContent = 'No answers have been submitted yet.';
    responseList.append(emptyState);
    return;
  }

  responses.forEach((response, index) => {
    const row = document.createElement('article');
    const summary = document.createElement('div');
    const label = document.createElement('p');
    const date = document.createElement('p');
    const open = document.createElement('button');

    row.className = 'response-row';
    label.className = 'response-label';
    label.textContent = `PRIVATE RESPONSE ${String(index + 1).padStart(2, '0')}`;
    date.className = 'response-date';
    date.textContent = formatSubmissionDate(response.submitted_at);
    open.className = 'text-link';
    open.type = 'button';
    open.textContent = 'Read complete response ↗';
    open.addEventListener('click', () => showAnswer(response));

    summary.append(label, date);
    row.append(summary, open);
    responseList.append(row);
  });
}

async function loadAnswers() {
  clearAnswerDetails();
  setAdminStatus('Loading private submissions…', false);
  responseCount.textContent = 'Loading…';

  const fields = ['id', 'submitted_at', ...answerFields.map(([field]) => field)].join(',');
  const allResponses = [];
  const pageSize = 100;
  let offset = 0;

  try {
    while (true) {
      const { data, error } = await supabase
        .from('zarka_friendship_answers')
        .select(fields)
        .order('submitted_at', { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (error) throw error;

      const page = data || [];
      allResponses.push(...page);
      if (page.length < pageSize) break;
      offset += pageSize;
    }

    renderAnswers(allResponses);
    setAdminStatus('Signed in as Imaad. Zarka’s answers are private to this admin account.', false);
  } catch (error) {
    console.error('Could not load private friendship answers:', error);
    responseCount.textContent = '';
    setAdminStatus(`Could not load submissions. Check the Supabase connection and admin role. ${error.message || ''}`, true);
  }
}

function renderStoryEditors(messages) {
  storyEditList.replaceChildren();
  const byKey = new Map((messages || []).map((item) => [item.key, item.message]));

  storyMessageDefinitions.forEach(([key, title], index) => {
    const wrapper = document.createElement('div');
    const heading = document.createElement('h4');
    const label = document.createElement('label');
    const textarea = document.createElement('textarea');

    wrapper.className = 'story-edit-item';
    heading.textContent = `${String(index + 1).padStart(2, '0')} / ${title}`;
    label.className = 'admin-field';
    label.textContent = 'Your message (leave blank to keep this envelope empty)';
    textarea.name = key;
    textarea.maxLength = 5000;
    textarea.rows = 4;
    textarea.value = byKey.get(key) || '';
    label.append(textarea);
    wrapper.append(heading, label);
    storyEditList.append(wrapper);
  });
}

async function loadStoryMessages() {
  setPanelStatus(storyAdminStatus, 'Loading your notes…', false);
  try {
    const { data, error } = await supabase
      .from('imaad_story_messages')
      .select('key, title, message, sort_order')
      .order('sort_order', { ascending: true });
    if (error) throw error;

    renderStoryEditors(data || []);
    setPanelStatus(
      storyAdminStatus,
      data && data.length === storyMessageDefinitions.length
        ? 'Edit any note and save it. Empty notes remain empty on the public page.'
        : 'Some note records are missing. Run the latest Supabase setup SQL before editing.',
      !data || data.length !== storyMessageDefinitions.length
    );
  } catch (error) {
    console.error('Could not load Imaad’s story notes:', error);
    setPanelStatus(storyAdminStatus, `Could not load story notes. ${error.message || 'Check Supabase setup.'}`, true);
  }
}

storyMessagesForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  saveStoryMessagesButton.disabled = true;
  setPanelStatus(storyAdminStatus, 'Saving your notes…', false);
  let savedCount = 0;
  const failedTitles = [];

  for (const [key, title] of storyMessageDefinitions) {
    const field = storyMessagesForm.elements.namedItem(key);
    try {
      const { error } = await supabase
        .from('imaad_story_messages')
        .update({ message: field.value.trim(), updated_at: new Date().toISOString() })
        .eq('key', key);
      if (error) throw error;
      savedCount += 1;
    } catch (error) {
      console.error(`Could not save story note "${title}":`, error);
      failedTitles.push(title);
    }
  }

  saveStoryMessagesButton.disabled = false;
  if (failedTitles.length) {
    setPanelStatus(
      storyAdminStatus,
      `Saved ${savedCount} of ${storyMessageDefinitions.length}. Could not save: ${failedTitles.join(', ')}.`,
      true
    );
  } else {
    setPanelStatus(storyAdminStatus, 'All six notes were saved to Supabase.', false);
  }
});

function setTimelineFormValues(form, entry) {
  form.elements.event_date.value = entry.event_date || '';
  form.elements.title.value = entry.title || '';
  form.elements.notes.value = entry.notes || '';
}

async function updateTimelineEntry(form, entry) {
  const values = {
    event_date: form.elements.event_date.value.trim(),
    title: form.elements.title.value.trim(),
    notes: form.elements.notes.value.trim()
  };
  const { error } = await supabase
    .from('imaad_private_timeline_entries')
    .update(values)
    .eq('id', entry.id);
  if (error) throw error;
}

async function deleteTimelineEntry(entry) {
  if (!window.confirm('Delete this private timeline entry permanently?')) return;
  setPanelStatus(timelineAdminStatus, 'Deleting entry…', false);
  try {
    const { error } = await supabase
      .from('imaad_private_timeline_entries')
      .delete()
      .eq('id', entry.id);
    if (error) throw error;
    await loadTimelineEntries();
    setPanelStatus(timelineAdminStatus, 'Timeline entry deleted.', false);
  } catch (error) {
    console.error('Could not delete private timeline entry:', error);
    setPanelStatus(timelineAdminStatus, `Could not delete the entry. ${error.message || ''}`, true);
  }
}

async function moveTimelineEntry(entry, direction) {
  const index = timelineRecords.findIndex((record) => record.id === entry.id);
  const targetIndex = index + direction;
  if (index < 0 || targetIndex < 0 || targetIndex >= timelineRecords.length) return;

  const other = timelineRecords[targetIndex];
  const temporaryOrder = Math.max(...timelineRecords.map((record) => record.sort_order)) + 1;
  setPanelStatus(timelineAdminStatus, 'Changing timeline order…', false);

  try {
    let result = await supabase
      .from('imaad_private_timeline_entries')
      .update({ sort_order: temporaryOrder })
      .eq('id', entry.id);
    if (result.error) throw result.error;
    result = await supabase
      .from('imaad_private_timeline_entries')
      .update({ sort_order: entry.sort_order })
      .eq('id', other.id);
    if (result.error) throw result.error;
    result = await supabase
      .from('imaad_private_timeline_entries')
      .update({ sort_order: other.sort_order })
      .eq('id', entry.id);
    if (result.error) throw result.error;

    await loadTimelineEntries();
    setPanelStatus(timelineAdminStatus, 'Timeline order updated.', false);
  } catch (error) {
    console.error('Could not change private timeline order:', error);
    await loadTimelineEntries();
    setPanelStatus(timelineAdminStatus, `Could not change order. ${error.message || ''}`, true);
  }
}

function renderTimelineEntries(entries) {
  timelineEntries.replaceChildren();
  if (!entries.length) {
    const empty = document.createElement('p');
    empty.className = 'admin-empty admin-card';
    empty.textContent = 'Your private timeline is empty. Add an entry above when you are ready.';
    timelineEntries.append(empty);
    return;
  }

  entries.forEach((entry, index) => {
    const form = document.createElement('form');
    const dateLabel = document.createElement('label');
    const dateInput = document.createElement('input');
    const titleLabel = document.createElement('label');
    const titleInput = document.createElement('input');
    const notesLabel = document.createElement('label');
    const notesInput = document.createElement('textarea');
    const actions = document.createElement('div');
    const save = document.createElement('button');
    const moveUp = document.createElement('button');
    const moveDown = document.createElement('button');
    const remove = document.createElement('button');

    form.className = 'timeline-edit-item';
    dateLabel.className = 'admin-field';
    dateLabel.textContent = 'Date or time';
    dateInput.name = 'event_date';
    dateInput.maxLength = 120;
    dateInput.type = 'text';
    dateLabel.append(dateInput);
    titleLabel.className = 'admin-field';
    titleLabel.textContent = 'Entry title';
    titleInput.name = 'title';
    titleInput.maxLength = 180;
    titleInput.required = true;
    titleLabel.append(titleInput);
    notesLabel.className = 'admin-field';
    notesLabel.textContent = 'Private notes';
    notesInput.name = 'notes';
    notesInput.maxLength = 4000;
    notesInput.rows = 3;
    notesInput.required = true;
    notesLabel.append(notesInput);
    actions.className = 'admin-form-actions';

    save.className = 'button button-dark';
    save.type = 'submit';
    save.textContent = 'Save entry';
    moveUp.className = 'button button-quiet';
    moveUp.type = 'button';
    moveUp.textContent = 'Move up';
    moveUp.disabled = index === 0;
    moveUp.addEventListener('click', () => moveTimelineEntry(entry, -1));
    moveDown.className = 'button button-quiet';
    moveDown.type = 'button';
    moveDown.textContent = 'Move down';
    moveDown.disabled = index === entries.length - 1;
    moveDown.addEventListener('click', () => moveTimelineEntry(entry, 1));
    remove.className = 'button button-quiet';
    remove.type = 'button';
    remove.textContent = 'Delete';
    remove.addEventListener('click', () => deleteTimelineEntry(entry));
    actions.append(save, moveUp, moveDown, remove);
    form.append(dateLabel, titleLabel, notesLabel, actions);
    setTimelineFormValues(form, entry);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      save.disabled = true;
      setPanelStatus(timelineAdminStatus, 'Saving private timeline entry…', false);
      try {
        await updateTimelineEntry(form, entry);
        await loadTimelineEntries();
        setPanelStatus(timelineAdminStatus, 'Private timeline entry saved.', false);
      } catch (error) {
        console.error('Could not save private timeline entry:', error);
        setPanelStatus(timelineAdminStatus, `Could not save the entry. ${error.message || ''}`, true);
      } finally {
        save.disabled = false;
      }
    });
    timelineEntries.append(form);
  });
}

async function loadTimelineEntries() {
  setPanelStatus(timelineAdminStatus, 'Loading private timeline…', false);
  try {
    const { data, error } = await supabase
      .from('imaad_private_timeline_entries')
      .select('id, event_date, title, notes, sort_order, created_at')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw error;
    timelineRecords = data || [];
    renderTimelineEntries(timelineRecords);
    setPanelStatus(timelineAdminStatus, 'Private timeline loaded for Imaad only.', false);
  } catch (error) {
    console.error('Could not load private timeline:', error);
    timelineRecords = [];
    timelineEntries.replaceChildren();
    setPanelStatus(timelineAdminStatus, `Could not load private timeline. ${error.message || ''}`, true);
  }
}

timelineAddForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = timelineAddForm.querySelector('button[type="submit"]');
  button.disabled = true;
  setPanelStatus(timelineAdminStatus, 'Adding private timeline entry…', false);
  const data = new FormData(timelineAddForm);

  try {
    const { error } = await supabase.from('imaad_private_timeline_entries').insert({
      event_date: String(data.get('event_date')).trim(),
      title: String(data.get('title')).trim(),
      notes: String(data.get('notes')).trim(),
      sort_order: timelineRecords.length
        ? Math.max(...timelineRecords.map((entry) => entry.sort_order)) + 1
        : 0
    });
    if (error) throw error;
    timelineAddForm.reset();
    await loadTimelineEntries();
    setPanelStatus(timelineAdminStatus, 'Private timeline entry added.', false);
  } catch (error) {
    console.error('Could not add private timeline entry:', error);
    setPanelStatus(timelineAdminStatus, `Could not add the entry. ${error.message || ''}`, true);
  } finally {
    button.disabled = false;
  }
});

function audioFileDetails(file) {
  const extension = file.name.split('.').pop().toLowerCase();
  const fallbackType = audioTypesByExtension[extension];
  const allowedTypes = new Set([
    'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/ogg',
    'audio/vorbis', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/x-aac',
    'audio/flac', 'audio/x-flac', 'audio/webm'
  ]);
  if (!fallbackType || (file.type && !allowedTypes.has(file.type))) {
    throw new Error('Choose a supported audio file: MP3, WAV, OGG, M4A, AAC, FLAC, or WebM.');
  }
  if (file.size < 1 || file.size > maxAudioBytes) {
    throw new Error('Audio files must be between 1 byte and 25 MB.');
  }
  return { extension, mimeType: file.type || fallbackType };
}

function showMusicPreview(file) {
  if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
  previewObjectUrl = '';
  musicPreview.removeAttribute('src');
  musicPreview.hidden = true;

  if (!file) return;
  try {
    audioFileDetails(file);
    previewObjectUrl = URL.createObjectURL(file);
    musicPreview.src = previewObjectUrl;
    musicPreview.hidden = false;
    setPanelStatus(musicAdminStatus, 'Preview the selected audio before uploading.', false);
  } catch (error) {
    setPanelStatus(musicAdminStatus, error.message, true);
  }
}

musicFileInput.addEventListener('change', () => showMusicPreview(musicFileInput.files[0]));

function renderMusicTracks(tracks) {
  musicAdminList.replaceChildren();
  if (!tracks.length) {
    const empty = document.createElement('p');
    empty.className = 'admin-empty admin-card';
    empty.textContent = 'No songs have been uploaded yet.';
    musicAdminList.append(empty);
    return;
  }

  tracks.forEach((track, index) => {
    const item = document.createElement('article');
    const info = document.createElement('div');
    const title = document.createElement('h4');
    const meta = document.createElement('p');
    const player = document.createElement('audio');
    const controls = document.createElement('div');
    const moveUp = document.createElement('button');
    const moveDown = document.createElement('button');
    const setDefault = document.createElement('button');
    const remove = document.createElement('button');

    item.className = 'music-admin-item';
    info.className = 'music-admin-meta';
    if (track.is_default) {
      const defaultLabel = document.createElement('span');
      defaultLabel.className = 'music-default';
      defaultLabel.textContent = 'DEFAULT TRACK';
      info.append(defaultLabel);
    }
    title.textContent = track.title;
    meta.className = 'response-date';
    meta.textContent = `${track.artist} · ${(track.file_size_bytes / (1024 * 1024)).toFixed(1)} MB`;
    info.append(title, meta);
    player.controls = true;
    player.preload = 'none';
    player.src = supabase.storage.from(musicBucket).getPublicUrl(track.storage_path).data.publicUrl;
    info.append(player);
    controls.className = 'music-admin-controls';

    moveUp.className = 'button button-quiet';
    moveUp.type = 'button';
    moveUp.textContent = '↑';
    moveUp.setAttribute('aria-label', `Move ${track.title} up`);
    moveUp.disabled = index === 0;
    moveUp.addEventListener('click', () => moveMusicTrack(track, -1));
    moveDown.className = 'button button-quiet';
    moveDown.type = 'button';
    moveDown.textContent = '↓';
    moveDown.setAttribute('aria-label', `Move ${track.title} down`);
    moveDown.disabled = index === tracks.length - 1;
    moveDown.addEventListener('click', () => moveMusicTrack(track, 1));
    setDefault.className = 'button button-quiet';
    setDefault.type = 'button';
    setDefault.textContent = track.is_default ? 'Default' : 'Set default';
    setDefault.disabled = track.is_default;
    setDefault.addEventListener('click', () => setDefaultTrack(track));
    remove.className = 'button button-quiet';
    remove.type = 'button';
    remove.textContent = 'Delete';
    remove.addEventListener('click', () => deleteMusicTrack(track));
    controls.append(moveUp, moveDown, setDefault, remove);
    item.append(info, controls);
    musicAdminList.append(item);
  });
}

async function loadMusicTracks() {
  setPanelStatus(musicAdminStatus, 'Loading music library…', false);
  try {
    const { data, error } = await supabase
      .from('friendship_music_tracks')
      .select('id, title, artist, storage_path, file_size_bytes, sort_order, is_default, is_published, created_at')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw error;
    musicRecords = data || [];
    renderMusicTracks(musicRecords);
    setPanelStatus(musicAdminStatus, 'Music library loaded. Only Imaad can manage these tracks.', false);
  } catch (error) {
    console.error('Could not load private music management data:', error);
    musicRecords = [];
    musicAdminList.replaceChildren();
    setPanelStatus(musicAdminStatus, `Could not load the music library. ${error.message || ''}`, true);
  }
}

musicUploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const file = musicFileInput.files[0];
  uploadMusicButton.disabled = true;
  setPanelStatus(musicAdminStatus, 'Validating and uploading audio…', false);
  let uploadedPath = '';

  try {
    if (!file) throw new Error('Choose an audio file first.');
    const { extension, mimeType } = audioFileDetails(file);
    const title = musicUploadForm.elements.title.value.trim();
    const artist = musicUploadForm.elements.artist.value.trim();
    if (!title || !artist) throw new Error('Enter both a song title and an artist name.');

    uploadedPath = `${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from(musicBucket)
      .upload(uploadedPath, file, {
        cacheControl: '3600',
        contentType: mimeType,
        upsert: false
      });
    if (uploadError) throw uploadError;

    const { error: metadataError } = await supabase.from('friendship_music_tracks').insert({
      title,
      artist,
      storage_path: uploadedPath,
      mime_type: mimeType,
      file_size_bytes: file.size,
      sort_order: musicRecords.length,
      is_default: !musicRecords.some((track) => track.is_default),
      is_published: true
    });

    if (metadataError) {
      const { error: cleanupError } = await supabase.storage.from(musicBucket).remove([uploadedPath]);
      if (cleanupError) {
        throw new Error(`Song details were not saved, and the uploaded file could not be cleaned up: ${cleanupError.message}`);
      }
      throw metadataError;
    }

    musicUploadForm.reset();
    showMusicPreview(null);
    await loadMusicTracks();
    setPanelStatus(musicAdminStatus, 'Song uploaded and published successfully.', false);
  } catch (error) {
    console.error('Music upload failed:', error);
    setPanelStatus(musicAdminStatus, `Upload failed. The song was not confirmed as published. ${error.message || ''}`, true);
  } finally {
    uploadMusicButton.disabled = false;
  }
});

async function moveMusicTrack(track, direction) {
  const index = musicRecords.findIndex((item) => item.id === track.id);
  const targetIndex = index + direction;
  if (index < 0 || targetIndex < 0 || targetIndex >= musicRecords.length) return;
  const other = musicRecords[targetIndex];

  setPanelStatus(musicAdminStatus, 'Changing playlist order…', false);
  try {
    let result = await supabase
      .from('friendship_music_tracks')
      .update({ sort_order: other.sort_order })
      .eq('id', track.id);
    if (result.error) throw result.error;
    result = await supabase
      .from('friendship_music_tracks')
      .update({ sort_order: track.sort_order })
      .eq('id', other.id);
    if (result.error) throw result.error;
    await loadMusicTracks();
    setPanelStatus(musicAdminStatus, 'Playlist order updated.', false);
  } catch (error) {
    console.error('Could not change music order:', error);
    await loadMusicTracks();
    setPanelStatus(musicAdminStatus, `Could not change playlist order. ${error.message || ''}`, true);
  }
}

async function setDefaultTrack(track) {
  setPanelStatus(musicAdminStatus, 'Changing default track…', false);
  try {
    let result = await supabase
      .from('friendship_music_tracks')
      .update({ is_default: false })
      .eq('is_default', true);
    if (result.error) throw result.error;
    result = await supabase
      .from('friendship_music_tracks')
      .update({ is_default: true })
      .eq('id', track.id);
    if (result.error) throw result.error;
    await loadMusicTracks();
    setPanelStatus(musicAdminStatus, `${track.title} is now the default starting song.`, false);
  } catch (error) {
    console.error('Could not change default music track:', error);
    await loadMusicTracks();
    setPanelStatus(musicAdminStatus, `Could not change the default track. ${error.message || ''}`, true);
  }
}

async function deleteMusicTrack(track) {
  if (!window.confirm(`Remove "${track.title}" from the playlist and storage?`)) return;
  const noOtherDefault = !musicRecords.some((item) => item.id !== track.id && item.is_default);
  setPanelStatus(musicAdminStatus, 'Removing song from the public playlist…', false);

  try {
    let result = await supabase
      .from('friendship_music_tracks')
      .update({ is_published: false, is_default: false })
      .eq('id', track.id);
    if (result.error) throw result.error;

    const { error: storageError } = await supabase.storage.from(musicBucket).remove([track.storage_path]);
    if (storageError) throw storageError;

    result = await supabase
      .from('friendship_music_tracks')
      .delete()
      .eq('id', track.id);
    if (result.error) throw result.error;

    if (track.is_default || noOtherDefault) {
      const nextTrack = musicRecords.find((item) => item.id !== track.id && item.is_published);
      if (nextTrack) {
        const { error: defaultError } = await supabase
          .from('friendship_music_tracks')
          .update({ is_default: true })
          .eq('id', nextTrack.id);
        if (defaultError) throw defaultError;
      }
    }

    await loadMusicTracks();
    setPanelStatus(musicAdminStatus, 'Song removed from the playlist and storage.', false);
  } catch (error) {
    console.error('Could not remove music track:', error);
    await loadMusicTracks();
    setPanelStatus(musicAdminStatus, `Could not fully remove the song. Check its storage and metadata, then retry. ${error.message || ''}`, true);
  }
}

function clearAdminData() {
  clearAnswerDetails();
  storyEditList.replaceChildren();
  timelineEntries.replaceChildren();
  musicAdminList.replaceChildren();
  timelineRecords = [];
  musicRecords = [];
  storyMessagesForm.reset();
  timelineAddForm.reset();
  musicUploadForm.reset();
  showMusicPreview(null);
}

async function selectAdminPanel(name) {
  activeAdminPanel = name;
  document.querySelectorAll('[data-admin-tab]').forEach((tab) => {
    const selected = tab.dataset.adminTab === name;
    tab.setAttribute('aria-selected', String(selected));
  });
  Object.entries(adminPanels).forEach(([panelName, panel]) => {
    panel.hidden = panelName !== name;
  });

  if (name === 'answers') await loadAnswers();
  if (name === 'story') await loadStoryMessages();
  if (name === 'timeline') await loadTimelineEntries();
  if (name === 'music') await loadMusicTracks();
}

function refreshCurrentPanel() {
  return selectAdminPanel(activeAdminPanel);
}

async function enterAdminDashboard(user) {
  if (user.app_metadata?.role !== 'admin') {
    const { error } = await supabase.auth.signOut();
    adminDashboard.hidden = true;
    adminLogin.hidden = false;
    setAdminStatus(
      error
        ? 'This account is not an admin, and sign-out did not complete. Close this page and try again.'
        : 'This account does not have Imaad’s admin role. No private data was loaded.',
      true
    );
    return;
  }

  adminLogin.hidden = true;
  adminDashboard.hidden = false;
  await selectAdminPanel('answers');
}

async function initializeAdmin() {
  const backend = window.friendshipSupabase;
  if (!backend || !backend.isConfigured()) {
    adminLogin.hidden = false;
    adminLoginButton.disabled = true;
    setAdminStatus('Supabase is not configured. Admin login is unavailable, and no private data can be accessed.', true);
    return;
  }

  adminLogin.hidden = false;
  adminLoginButton.disabled = false;
  setAdminStatus('Sign in with Imaad’s Supabase account. No private data loads before admin verification.', false);

  try {
    supabase = await backend.getClient();
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (data.session) await enterAdminDashboard(data.session.user);
  } catch (error) {
    console.error('Could not initialize the private dashboard:', error);
    setAdminStatus(`Secure login could not be initialized. ${error.message || 'Check the connection and try again.'}`, true);
  }
}

adminLogin.addEventListener('submit', async (event) => {
  event.preventDefault();
  adminLoginButton.disabled = true;
  setAdminStatus('Signing in securely…', false);

  try {
    if (!supabase) supabase = await window.friendshipSupabase.getClient();
    const formData = new FormData(adminLogin);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: formData.get('email'),
      password: formData.get('password')
    });
    if (error) throw error;
    await enterAdminDashboard(data.user);
  } catch (error) {
    console.error('Admin sign-in failed:', error);
    setAdminStatus(`Sign-in failed. No private data was loaded. ${error.message || 'Check your email, password, and connection.'}`, true);
  } finally {
    adminLogin.elements.password.value = '';
    adminLoginButton.disabled = false;
  }
});

document.querySelectorAll('[data-admin-tab]').forEach((tab) => {
  tab.addEventListener('click', () => selectAdminPanel(tab.dataset.adminTab));
});

document.querySelector('#refreshCurrentPanel').addEventListener('click', refreshCurrentPanel);
document.querySelector('#backToResponses').addEventListener('click', () => {
  answerDetail.hidden = true;
  responseListPanel.hidden = false;
});

document.querySelector('#adminLogout').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    clearAdminData();
    adminDashboard.hidden = true;
    adminLogin.hidden = false;
    setAdminStatus('You have signed out. Private data is no longer displayed.', false);
  } catch (error) {
    console.error('Admin sign-out failed:', error);
    setAdminStatus(`Could not sign out securely. ${error.message || 'Please close this page and try again.'}`, true);
  } finally {
    button.disabled = false;
  }
});

initializeAdmin();

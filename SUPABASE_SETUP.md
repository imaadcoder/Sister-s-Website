# Connect Supabase to the website

The website's Project URL and browser-safe publishable key are already in [`supabase-config.js`](./supabase-config.js). The project responds, but the database setup SQL has not been run yet, so submissions, story notes, timeline management, and music management are not ready.

## Step-by-step setup

1. **Open your project.** Sign in at [Supabase](https://supabase.com/dashboard) and select the project you created.
2. **Open the SQL Editor.** In the left sidebar, choose **SQL Editor**, then **New query**.
3. **Run the website schema.** In VS Code, open [`supabase/setup.sql`](./supabase/setup.sql), select all of its contents, and copy them. Paste the SQL into the Supabase query editor and click **Run**. Wait for the query to finish successfully; it creates the tables, access policies, and music Storage bucket. If Supabase reports an error, stop and resolve it before using the website.
4. **Check Imaad's admin user.** The admin account and role were reported as ready. If sign-in later says the account is not an admin, check the role setup in the Supabase Auth user settings or use the admin-role SQL in Supabase's SQL Editor. Never put an admin password or service-role key in website files.
5. **Keep the website connection values in place.** [`supabase-config.js`](./supabase-config.js) already contains the Project URL and publishable key supplied for this project. You do not need to paste them into any other file. These are browser-facing values; never replace the publishable key with a `service_role` or `sb_secret_` key.
6. **Host the website.** For real use, publish the website files together on an HTTPS static host. Keep `index.html`, `style.css`, `script.js`, `supabase-config.js`, `supabase-client.js`, `admin.html`, and `admin.js` in the same website folder; keep the SQL file in its `supabase` subfolder. Opening the HTML directly is useful for a preview, but HTTPS hosting is recommended for sign-in and audio behavior.
7. **Refresh and verify.** Open the deployed `index.html`; the questionnaire should be available, but it only confirms submission after Supabase accepts it. Visit `admin.html`, sign in, and verify that the dashboard loads. Do not treat an error or missing-table message as a successful connection.

## Where to add notes and music

After step 3 succeeds, open `admin.html` on the deployed website and sign in as Imaad:

- **Imaad's story notes:** choose that dashboard tab, fill in the messages for the six envelopes, and click **Save Story Notes**. Zarka can read these notes on the public page; only Imaad's admin account can edit them.
- **Music:** choose **Music library**, select an MP3, WAV, OGG, M4A, AAC, FLAC, or WebM file (up to 25 MB), enter its title and artist, preview it, then click **Upload and Publish Song**. Use the track controls to reorder songs, choose the default, or delete a song. To replace a track, upload its new version, remove the old one, then reorder if needed.
- **Private timeline:** choose **Private timeline**. It is only in the authenticated dashboard and is not included in the public page.
- **Zarka's answers:** Zarka submits them in Chapter 2 of the public page. Imaad reads the responses and submission times in **Zarka's answers** in the dashboard.

## Website files

- [`index.html`](./index.html) — public friendship story and questionnaire.
- [`style.css`](./style.css) — responsive visual design and animations.
- [`script.js`](./script.js) — welcome flow, questionnaire submission, story notes, quiz, and music player.
- [`admin.html`](./admin.html) and [`admin.js`](./admin.js) — private login and dashboard for answers, Imaad's notes, timeline, and music.
- [`supabase-config.js`](./supabase-config.js) — Project URL and publishable key used by the browser.
- [`supabase-client.js`](./supabase-client.js) — creates the public and authenticated Supabase clients.
- [`supabase/setup.sql`](./supabase/setup.sql) — database tables, row-level security policies, and Storage bucket setup.
- [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md) — these connection and usage instructions.

## Security notes

- The questionnaire can be submitted without a Zarka account. Its answers are readable only by Imaad's admin account.
- The private timeline is protected by Supabase grants and row-level security, not by hiding a public section.
- Uploaded music is publicly playable by design; only an authenticated Imaad admin can manage the music library.
- Never upload audio you do not have permission to publish. Never place passwords, database passwords, service-role keys, or `sb_secret_` keys in frontend files.

# Millim

What you can spend, any day of the year. Everything is stored on the phone; there is no server.

## Put it online

1. Upload every file here, with the `pics`, `ocr` and `.github` folders, to the top of a GitHub repository. If an older version is there, let these files replace it.
2. Pick one:
   - Vercel: sign in with GitHub, Add New, Project, import the repository, leave the settings as they are, Deploy.
   - GitHub Pages: Settings, Pages, Deploy from a branch, `main` and `/(root)`, Save.
3. Send people the link. It opens a page with a Get the app button and the steps for their phone. After installing, the same link opens as the app.

Each address keeps its own data, so if you move to a new link, take a backup in the old app and restore it in the new one.

If the `.github` folder doesn't upload, choose Add file, Create new file, name it `.github/workflows/alerts.yml` and paste the contents of that file.

## Phone alerts (optional)

1. In the app: Alerts, Set it up, Allow and make the code, Copy the code.
2. On GitHub: Settings, Secrets and variables, Actions, New repository secret. Name it `ALERTS` and paste the code.
3. Actions tab, Alerts, Run workflow. A test alert should arrive within a minute or two.

Alerts go out once a day, at 06:17 UTC or somewhat later when GitHub is busy. GitHub pauses scheduled runs in public repositories after 60 days without a change, so edit any file now and then. Make a new code when your dates change; the app reminds you.

## Say it, type it or show it

Add takes several entries at once, spoken, typed or from a photo, and lists what it understood before anything is saved.

- Speech is turned into text by the phone's own speech service, which may use Apple's or Google's servers. The app never keeps the sound.
- On an iPhone, recording inside an installed app can be blocked. The app then points to the microphone on the keyboard, which does the same job.
- Photos are read on the phone by the files in `ocr`. About 9 MB is fetched the first time and kept for offline use. Photos are not saved or sent.

## Keep private

Never upload a backup file or the alert code to the repository.

## Changing files

After any change, raise the number in `VER` at the top of `sw.js` so phones pick up the new version. If you change a file in `ocr`, raise `reader-1` in the same file too.

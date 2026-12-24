# Winnipeg Weather Channel

A retro Winnipeg weather channel in your browser, built from live Environment Canada data and styled after the old cable-TV weather channel.

**Live page:** https://pmaquinn.github.io/wpg-weatherchannel/

It cycles through current conditions, the city forecast, temperature statistics, Manitoba / western / eastern Canada temperatures, the hourly forecast and Manitoba precipitation, with a CBC Manitoba headline ticker along the bottom. It scales to fit desktop, TV and vertical phone screens.

## How it works

GitHub Pages is static, so the data is prepared ahead of time:

1. A [scheduled GitHub Action](.github/workflows/pages.yml) runs every ~15 minutes (GitHub may delay scheduled runs).
2. `scripts/build-data.js` fetches the Winnipeg forecast, 21 other stations, yesterday's climate data and the CBC headlines, and writes `site/data/weatherchan.json`.
3. The `site/` folder is deployed to GitHub Pages. The page reads the JSON and refreshes it every minute.

If Winnipeg (or more than five other stations) can't be fetched, the run fails and the last good deployment stays live. The time in the first line of the page is when the data was fetched, so stale data is visible.

Scheduled workflows in a public repository are disabled by GitHub after 60 days without repository activity. If the page stops updating, re-enable the workflow under **Actions** or push any commit.

## Run locally

```
npm install
npm run build-data
npm run serve
```

Then open http://127.0.0.1:8080/wpg-weatherchannel/ (set `PORT` to change it).

To change the stations on the pages, edit `lib/profile.js`.

## Credits and licences

- Layout and pages are modelled on [probnot/wpg-weatherchan](https://github.com/probnot/wpg-weatherchan), a Python recreation of the Winnipeg weather channel (MIT licence).
- Weather data: Environment and Climate Change Canada, used under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
- Headlines: [CBC Manitoba RSS feed](https://www.cbc.ca/rss/). CBC's feeds are offered for personal use; headline text belongs to CBC.
- Fonts (in `site/fonts/`), included to match the original look. They are **not** under this repository's control, and their licences are unclear, so check them before reusing this repository:
  - Star3000: from [TWCClassics](https://twcclassics.com/downloads.html)
  - VCR OSD Mono: from [dafont](https://www.dafont.com/vcr-osd-mono.font)
  - 7-Segment Normal: by brynda1231 on [FontStruct](http://fontstruct.com/) (its file says "All rights reserved")

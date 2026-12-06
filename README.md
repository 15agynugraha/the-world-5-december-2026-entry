<div align="center">

[![make.fun · news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/imxago58-code/the-world-5-december-2026-entry/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/imxago58-code/the-world-5-december-2026-entry/reward.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)

# The World — Saturday 5 December 2026

</div>

One day of world news on one 1024x1024 page: my entry for the make.fun
bounty [news-image-20261205](https://make.fun/bounty/news-image-20261205)
("Sum up 5 December's world news in one image").

## The image

A newspaper front page drawn entirely in code, reporting Saturday 5 December
2026 in eight cards: the US F-16 pilot rescued by a drone boat near the
Strait of Hormuz; the Balochistan Liberation Front raid on a Canadian-owned
mine in Pakistan (8 killed); incumbent Adama Barrow leading The Gambia's
5 December presidential count; the 24th Doha Forum opening with Syrian
President al-Sharaa arriving; France deporting climate academic Andreas
Malm; the France–Russia row over a fabricated Macron transcript; new EU
sanctions over attacks on Ukrainian civilians; and Christine Lagarde being
elected to lead the World Economic Forum.

## Run

```bash
node main.ts            # Node 22+ (type stripping); writes /output/entry.png
MAKEFUN_OUTPUT_DIR=out node main.ts   # or any directory you like
```

No dependencies, no network, no fonts: the 5x7 glyph font, the layout and
the PNG encoder all live in `main.ts`. Run it twice — both runs write
byte-identical files.

## License

MIT — see [LICENSE](LICENSE).

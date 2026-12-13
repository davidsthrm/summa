<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.png">
  <img alt="summa: how do i keep 25 courses in my head until the exam?" src="docs/assets/hero-light.png">
</picture>

## summa
**how do i keep 25 courses in my head until the exam?**<br>
all about learning, memory and games.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/demo-dark.gif">
  <img alt="two flag questions in the app: one answered right, one wrong, with the look-alike flags shown" src="docs/assets/demo-light.gif" width="800">
</picture>

Summa is the learning app I use for my degree. Each course is a mountain, each topic a waypoint on the path up, and the summit is the exam. Questions start as multiple choice and turn into free text once you know them. The app checks free text on the device and allows for typos and word endings.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/loop-dark.svg">
  <img alt="six boxes: a right answer moves a question one box up, a wrong one sends it back to box 0" src="docs/assets/loop-light.svg" width="800">
</picture>

Every question sits in one of six boxes. A right answer moves it one box up and doubles the time until it comes back, a wrong one sends it back to box 0. When a course has an exam date, every question below box 4 is due again by 6 am on exam day. Height metres, a daily goal and a streak make it a game.

**Answer in your own words, see it again after 1, 2, 4, 8 and 16 days.**

My own copy holds 25 courses. Most are built from lecture slides, so they stay private. This repo has the engine and one course anyone can play: the flags of the world, 197 countries. The app is in German and runs from one html file, offline. [Try it in the browser](https://davidsthrm.github.io/summa/).

<sub>in daily use, dev notes in [docs/dev.md](docs/dev.md)<br>
vanilla js, one html file, node, playwright, cloudflare pages, d1<br>
country data ODbL, flag images MIT, font OFL, details in [NOTICE.md](NOTICE.md)</sub>

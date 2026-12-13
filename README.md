<picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.png">
<img alt="summa: how do i climb to the exam and still know the trail a year later?" src="docs/assets/hero-light.png"></picture>

## summa
**how do i climb to the exam and still know the trail a year later?**<br>
all about exam prep, games and getting knowledge back.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/demo-dark.gif">
<img alt="the first waypoint of the business demo course: one question answered right, one wrong, with the explanation" src="docs/assets/demo-light.gif" width="800"></picture>

Summa is the learning app I use for my degree. Each course is a mountain and the exam is its summit. A guide (Wanderführer) explains the course chapter by chapter, and each chapter is a waypoint with its own quiz. Height metres, a daily goal and a logbook of real summits make it a game.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/trail-dark.svg">
<img alt="a mountain with four waypoints up to the exam, then an arrow to the Fundus, where fog over a waypoint marks questions that are due again" src="docs/assets/trail-light.svg" width="800"></picture>

After the exam a course moves to the Fundus, sorted by topic. It rests there until I switch on long-term review. Then its due questions come back in the daily review, and fog over a waypoint marks where they are.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/loop-dark.svg">
<img alt="six boxes: a right answer moves a question one box up, a wrong one sends it back to box 0" src="docs/assets/loop-light.svg" width="800"></picture>

Every question sits in one of six boxes. A right answer moves it one box up and doubles the time until it comes back, a wrong one sends it back to box 0. When a course has an exam date, every question below box 4 is due again by 6 am on exam day. Questions start as multiple choice and turn into free text once you know them; the app checks free text on the device and allows for typos and word endings.

**Answer in your own words, see it again after 1, 2, 4, 8 and 16 days, and keep old courses in review after the exam.**

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/skill-dark.svg">
<img alt="slides, exercise sheet and mock exam go into a Claude skill, which builds a course: guide, waypoints and an exercise list" src="docs/assets/skill-light.svg" width="800"></picture>

My courses come from lecture scripts: a Claude skill turns slides, exercise sheet and mock exam into a guide, quizzes and an exercise list, then checks every number. Those courses stay private. This repo has the engine and two courses anyone can play: business basics, written for this demo, and the flags of the world. The app is in German and runs from one html file, offline. [Try it in the browser](https://davidsthrm.github.io/summa/).

<sub>in daily use, dev notes in [docs/dev.md](docs/dev.md)<br>
vanilla js, one html file, node, playwright, cloudflare pages, d1<br>
country data ODbL, flag images MIT, font OFL, details in [NOTICE.md](NOTICE.md)</sub>

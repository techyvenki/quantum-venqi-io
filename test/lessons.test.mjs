// Catches a broken or half-written lesson before it is deployed. Run: node --test test/lessons.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const pages = readdirSync(new URL('../pages', import.meta.url)).map((f) => read('pages/' + f));
const outline = read('_data/course.yml');

for (const file of readdirSync(new URL('../assets/js/lessons', import.meta.url))) {
  test(file, () => {
    const window = {};
    runInNewContext(read('assets/js/lessons/' + file), { window });
    const lesson = window.VENQI_LESSON;
    assert.equal(lesson.id + '.js', file, 'id must match the file name');
    assert.ok(lesson.goals.length && lesson.scenes.length);
    for (const scene of lesson.scenes) {
      for (const field of ['short', 'title', 'tag', 'text', 'key', 'say', 'draw']) assert.ok(scene[field], `${scene.short}: missing ${field}`);
      if (scene.quiz) assert.ok(scene.quiz.options[scene.quiz.answer] && scene.quiz.why, `${scene.short}: bad quiz`);
    }
    const page = pages.find((p) => p.includes(`\nlesson: ${lesson.id}\n`));
    assert.ok(page, 'no page uses this lesson');
    const url = page.match(/^permalink: (\S+)$/m)[1];
    assert.ok(outline.includes(`url: ${url},`), `add ${url} to _data/course.yml`);
  });
}

test('every outline lesson url has a page', () => {
  for (const [, url] of outline.matchAll(/url: (\/[^,}]*)/g)) assert.ok(pages.some((p) => p.includes(`\npermalink: ${url}\n`)), url);
  assert.ok(existsSync(new URL('../_layouts/course.html', import.meta.url)));
});
